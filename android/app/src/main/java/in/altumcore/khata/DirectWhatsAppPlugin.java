package in.altumcore.khata;

import android.app.Activity;
import android.content.ClipData;
import android.content.Context;
import android.content.Intent;
import android.net.Uri;
import android.os.Build;
import android.webkit.MimeTypeMap;
import androidx.core.content.FileProvider;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import java.io.File;

@CapacitorPlugin(name = "DirectWhatsApp")
public class DirectWhatsAppPlugin extends Plugin {

    private static final String[] WHATSAPP_PACKAGES = {
        "com.whatsapp",
        "com.whatsapp.w4b"
    };

    private File resolveLocalFile(String rawPath) {
        if (rawPath == null || rawPath.isEmpty()) {
            return null;
        }
        String decodedPath = rawPath;
        if (rawPath.startsWith("file://")) {
            Uri parsed = Uri.parse(rawPath);
            String uriPath = parsed.getPath();
            if (uriPath != null && !uriPath.isEmpty()) {
                decodedPath = uriPath;
            } else {
                decodedPath = rawPath.substring("file://".length());
            }
        }
        return new File(decodedPath);
    }

    private String normalizePhone(String rawPhone) {
        if (rawPhone == null) {
            return "";
        }
        String digits = rawPhone.replaceAll("[^0-9]", "");
        if (digits.length() == 11 && digits.startsWith("0")) {
            digits = digits.substring(1);
        }
        if (digits.length() == 10) {
            return "91" + digits;
        }
        return digits;
    }

    private String resolveMimeType(File file) {
        String name = file.getName();
        int dot = name.lastIndexOf('.');
        if (dot >= 0 && dot < name.length() - 1) {
            String ext = name.substring(dot + 1).toLowerCase();
            String mime = MimeTypeMap.getSingleton().getMimeTypeFromExtension(ext);
            if (mime != null && mime.startsWith("image/")) {
                return mime;
            }
        }
        return "image/*";
    }

    @PluginMethod
    public void shareImageToNumber(PluginCall call) {
        String rawPhone = call.getString("phone", "");
        String message = call.getString("message", "");
        String filePath = call.getString("filePath");

        if (filePath == null || filePath.trim().isEmpty()) {
            call.reject("filePath is required");
            return;
        }

        File file = resolveLocalFile(filePath);
        if (file == null || !file.exists() || !file.isFile()) {
            call.reject("File does not exist: " + filePath);
            return;
        }

        Context context = getContext();
        Activity activity = getActivity();
        Uri contentUri;
        try {
            contentUri = FileProvider.getUriForFile(
                context,
                context.getPackageName() + ".fileprovider",
                file
            );
        } catch (IllegalArgumentException ex) {
            call.reject("Unable to share file URI: " + ex.getMessage());
            return;
        }

        String cleanPhone = normalizePhone(rawPhone);
        String mimeType = resolveMimeType(file);
        Exception lastError = null;

        for (String pkg : WHATSAPP_PACKAGES) {
            try {
                Intent intent = new Intent(Intent.ACTION_SEND);
                intent.setType(mimeType);
                intent.setPackage(pkg);
                if (cleanPhone.length() >= 10) {
                    intent.putExtra("jid", cleanPhone + "@s.whatsapp.net");
                }
                intent.putExtra(Intent.EXTRA_STREAM, contentUri);
                if (message != null && !message.isEmpty()) {
                    intent.putExtra(Intent.EXTRA_TEXT, message);
                }
                if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) {
                    intent.setClipData(ClipData.newRawUri("", contentUri));
                }
                intent.addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION);

                if (activity != null && !activity.isFinishing()) {
                    activity.startActivity(intent);
                } else {
                    intent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
                    context.startActivity(intent);
                }

                JSObject ret = new JSObject();
                ret.put("success", true);
                ret.put("package", pkg);
                call.resolve(ret);
                return;
            } catch (Exception e) {
                lastError = e;
            }
        }

        call.reject("WhatsApp launch failed: " + (lastError != null ? lastError.getMessage() : "not installed"));
    }
}
