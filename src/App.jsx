import React, { useState, useEffect, useRef, useCallback } from 'react';
import { Capacitor } from '@capacitor/core';
import { App as CapApp } from '@capacitor/app';
import { Plus, Eye, EyeOff, Sun, Moon } from 'lucide-react';
import { useKhata } from './context/KhataContext';
import { useLanguage } from './context/LanguageContext';
import { useTheme } from './context/ThemeContext';
import { useToast } from './components/GlassToast';
import { SplashScreen } from './components/SplashScreen';
import { OnboardingModal } from './components/OnboardingModal';
import { HomeView } from './components/HomeView';
import { CustomersView } from './components/CustomersView';
import { HistoryView } from './components/HistoryView';
import { ReportsView } from './components/ReportsView';
import { SettingsView } from './components/SettingsView';
import { CustomerPassbookModal } from './components/CustomerPassbookModal';
import { TransactionModal } from './components/TransactionModal';
import { AddCustomerModal } from './components/AddCustomerModal';
import { RemindersModal } from './components/RemindersModal';
import { ReceiptModal } from './components/ReceiptModal';
import { GlassDock } from './components/GlassDock';
import { GlassDialog } from './components/GlassDialog';
import { PinLockScreen } from './components/PinLockScreen';
import { triggerHaptic } from './utils/haptics';
import { handleTopBackPress } from './utils/backHandler';
import { MOTION_TIMING } from './utils/motion';

const TAB_ORDER = ['home', 'customers', 'history', 'reports', 'settings'];

export function App() {
  const {
    shop,
    customers,
    suppliers,
    allAccounts,
    transactions,
    cashbook,
    history,
    totalReceivables,
    totalPayables,
    todayCollected,
    todayGiven,
    storageWarning,
    clearStorageWarning,
    setupShop,
    addCustomer,
    updateCustomer,
    toggleFavorite,
    archiveCustomer,
    markReminded,
    deleteCustomer,
    restoreDeletedCustomer,
    addTransaction,
    updateTransaction,
    settleCustomerAccount,
    deleteTransaction,
    restoreDeletedTransaction,
    addCashbookEntry,
    deleteCashbookEntry,
    restoreCashbookEntry,
    undoHistoryItem,
    deleteHistoryItem,
    clearHistory
  } = useKhata();

  const { lang, toggleLanguage, t } = useLanguage();
  const { isDark, toggleTheme, hideBalances, toggleHideBalances } = useTheme();
  const { showToast } = useToast();

  // Fast 0.92s Splash with guaranteed CSS fade-out unmount (zero stuck overlay)
  const [showSplash, setShowSplash] = useState(true);
  const [splashExiting, setSplashExiting] = useState(false);
  const [isUnlocked, setIsUnlocked] = useState(false);
  const splashExitTimerRef = useRef(null);

  const dismissSplash = useCallback(() => {
    setSplashExiting((already) => {
      if (already) return true;
      splashExitTimerRef.current = setTimeout(() => {
        setShowSplash(false);
      }, MOTION_TIMING.splashExitMs);
      return true;
    });
  }, []);

  useEffect(() => {
    const timer = setTimeout(dismissSplash, 920);
    return () => {
      clearTimeout(timer);
      if (splashExitTimerRef.current) clearTimeout(splashExitTimerRef.current);
    };
  }, [dismissSplash]);

  useEffect(() => {
    if (!storageWarning) return;
    showToast({ message: t.storageError, type: 'error', duration: 5000 });
    clearStorageWarning();
  }, [storageWarning, clearStorageWarning, showToast, t.storageError]);

  const [currentTab, setCurrentTab] = useState('home');
  const [tabDirection, setTabDirection] = useState(1);

  const switchTab = (nextTab) => {
    if (nextTab === currentTab) return;
    const prevIdx = TAB_ORDER.indexOf(currentTab);
    const nextIdx = TAB_ORDER.indexOf(nextTab);
    setTabDirection(nextIdx >= prevIdx ? 1 : -1);
    setCurrentTab(nextTab);
    window.scrollTo(0, 0);
  };

  // Scroll-aware Liquid Glass header
  const [isScrolled, setIsScrolled] = useState(false);
  useEffect(() => {
    const onScroll = () => setIsScrolled(window.scrollY > 12);
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  // Modals / Sheets state
  const [txModal, setTxModal] = useState({
    isOpen: false,
    type: 'diya',
    preSelectedCustomerId: null,
    editingTransaction: null
  });
  const [customerSheet, setCustomerSheet] = useState({ isOpen: false, editing: null, defaultType: 'customer' });
  const [isRemindersOpen, setIsRemindersOpen] = useState(false);
  const [activePassbookCustomer, setActivePassbookCustomer] = useState(null);
  const [receiptCustomer, setReceiptCustomer] = useState(null);
  const [dialogNotice, setDialogNotice] = useState(null);

  const openAddCustomer = (defaultType = 'customer') => {
    setCustomerSheet({ isOpen: true, editing: null, defaultType });
  };

  const openEditCustomer = (cust) => {
    setCustomerSheet({ isOpen: true, editing: cust, defaultType: cust.accountType || 'customer' });
  };

  // Android Hardware Back Button Stack
  const lastBackRef = useRef(0);
  const stateRef = useRef({});
  stateRef.current = {
    dialogNotice,
    isRemindersOpen,
    receiptCustomer,
    txModal,
    customerSheet,
    activePassbookCustomer,
    currentTab
  };

  useEffect(() => {
    if (!Capacitor.isNativePlatform()) return;
    let listenerHandle = null;

    CapApp.addListener('backButton', () => {
      // First dismiss any topmost open sheet, dialog, picker, or action menu
      if (handleTopBackPress()) return;

      const s = stateRef.current;
      if (s.dialogNotice) return setDialogNotice(null);
      if (s.isRemindersOpen) return setIsRemindersOpen(false);
      if (s.receiptCustomer) return setReceiptCustomer(null);
      if (s.txModal.isOpen) return setTxModal({ isOpen: false, type: 'diya', preSelectedCustomerId: null, editingTransaction: null });
      if (s.customerSheet.isOpen) return setCustomerSheet({ isOpen: false, editing: null, defaultType: 'customer' });
      if (s.activePassbookCustomer) return setActivePassbookCustomer(null);
      if (s.currentTab !== 'home') {
        setTabDirection(-1);
        setCurrentTab('home');
        return;
      }

      const now = Date.now();
      if (now - lastBackRef.current < 2000) {
        CapApp.exitApp();
      } else {
        lastBackRef.current = now;
        showToast({ message: t.pressBackAgain, type: 'info', duration: 1900 });
      }
    }).then((handle) => {
      listenerHandle = handle;
    });

    return () => {
      listenerHandle?.remove();
    };
  }, [showToast, t.pressBackAgain]);

  const activeAccountList = allAccounts.filter((c) => !c.archived);

  const handleOpenTransaction = (type, custId = null, editingTx = null) => {
    if (!editingTx && activeAccountList.length === 0) {
      setDialogNotice({
        title: t.noCustomerNoticeTitle,
        message: t.noCustomerNoticeMsg,
        action: () => openAddCustomer('customer')
      });
      return;
    }
    setTxModal({ isOpen: true, type, preSelectedCustomerId: custId, editingTransaction: editingTx });
  };

  const handleDeleteCustomer = (customerId) => {
    const snapshot = deleteCustomer(customerId);
    if (!snapshot) return;
    showToast({
      message: `${snapshot.customer.name} ${lang === 'hi' ? 'डिलीट हो गया' : 'deleted'}`,
      type: 'info',
      duration: 5000,
      actionLabel: t.undo,
      onAction: () => {
        restoreDeletedCustomer(snapshot);
        showToast({ message: lang === 'hi' ? 'अकाउंट वापस आ गया!' : 'Account restored!', type: 'success' });
      }
    });
  };

  const handleDeleteTransaction = (txId) => {
    const snapshot = deleteTransaction(txId);
    if (!snapshot) return;
    showToast({
      message: lang === 'hi' ? 'एंट्री डिलीट हो गई' : 'Entry deleted',
      type: 'info',
      duration: 5000,
      actionLabel: t.undo,
      onAction: () => {
        restoreDeletedTransaction(snapshot);
        showToast({ message: lang === 'hi' ? 'एंट्री वापस आ गई!' : 'Entry restored!', type: 'success' });
      }
    });
  };

  const handleDeleteCashbookEntry = (id) => {
    const entry = deleteCashbookEntry(id);
    if (!entry) return;
    showToast({
      message: lang === 'hi' ? 'एंट्री डिलीट हो गई' : 'Entry deleted',
      type: 'info',
      duration: 5000,
      actionLabel: t.undo,
      onAction: () => {
        restoreCashbookEntry(entry);
        showToast({ message: lang === 'hi' ? 'एंट्री वापस आ गई!' : 'Entry restored!', type: 'success' });
      }
    });
  };

  const livePassbookCustomer = activePassbookCustomer
    ? activeAccountList.find((c) => c.id === activePassbookCustomer.id) || null
    : null;

  const liveReceiptCustomer = receiptCustomer
    ? activeAccountList.find((c) => c.id === receiptCustomer.id) || null
    : null;

  const isLocked = Boolean(shop.isConfigured && shop.pinEnabled && shop.pinCode && !isUnlocked);

  return (
    <div className="min-h-[100dvh] relative pb-dock-safe max-w-md mx-auto">
      {/* Lightweight Static Liquid Mesh Aurora Background (0% GPU animation cost) */}
      <div className="liquid-mesh-bg" />

      {/* Fast Splash Screen (guaranteed unmount with pointer-events: none while fading) */}
      {showSplash && <SplashScreen exiting={splashExiting} onSkip={dismissSplash} />}

      {!showSplash && isLocked && (
        <PinLockScreen
          mode="unlock"
          expectedPin={shop.pinCode}
          onUnlock={() => setIsUnlocked(true)}
        />
      )}

      {!showSplash && !isLocked && (
        <>
          {/* Onboarding Wizard */}
          <OnboardingModal isOpen={!shop.isConfigured} onComplete={setupShop} />

      {/* Floating Scroll-Aware Liquid Glass Header */}
      <header className="sticky top-0 z-40 pt-safe px-3 pb-2">
        <div
          data-scrolled={isScrolled ? 'true' : 'false'}
          className="lg-header-pill rounded-[24px] px-2.5 py-2 flex items-center justify-between gap-2"
        >
          <div className="flex items-center gap-2.5 min-w-0">
            {shop.logo ? (
              <img
                src={shop.logo}
                alt="Logo"
                className="w-9 h-9 rounded-[13px] object-cover shadow-sm border border-white/75 dark:border-white/25 shrink-0"
              />
            ) : (
              <img
                src="/icon.svg"
                alt="AltumKhata"
                className="w-9 h-9 rounded-[13px] object-cover shadow-sm shadow-indigo-500/25 border border-white/65 dark:border-white/20 shrink-0"
              />
            )}
            <div className="min-w-0">
              <div className="flex items-center gap-1.5">
                <h1 className="font-extrabold text-ink text-[15px] tracking-[-0.02em] leading-tight truncate">
                  Altum<span className="text-blue-600 dark:text-sky-400">Khata</span>
                </h1>
              </div>
              <p className="text-[11px] font-medium text-ink-muted leading-tight truncate">
                {shop.shopName || t.appSubtitle}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            {/* Grouped Utility Glass Capsule */}
            <div className="lg-capsule rounded-full p-0.5 flex items-center">
              <button
                type="button"
                onClick={toggleHideBalances}
                title={hideBalances ? t.showBalances : t.hideBalances}
                aria-label={hideBalances ? t.showBalances : t.hideBalances}
                className="w-7 h-7 rounded-full flex items-center justify-center text-ink-secondary press-btn"
              >
                {hideBalances ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
              </button>

              <span className="w-px h-3.5 bg-slate-500/18 dark:bg-white/15" aria-hidden="true" />

              <button
                type="button"
                onClick={toggleTheme}
                title={t.appearance}
                aria-label={t.appearance}
                className="w-7 h-7 rounded-full flex items-center justify-center text-ink-secondary press-btn"
              >
                {isDark ? <Sun className="w-3.5 h-3.5 text-amber-300" /> : <Moon className="w-3.5 h-3.5" />}
              </button>

              <span className="w-px h-3.5 bg-slate-500/18 dark:bg-white/15" aria-hidden="true" />

              <button
                type="button"
                onClick={() => {
                  triggerHaptic('selection');
                  toggleLanguage();
                }}
                aria-label={t.languageLabel}
                className="w-7 h-7 rounded-full flex items-center justify-center text-ink font-extrabold text-[10px] press-btn"
              >
                {lang === 'hi' ? 'EN' : 'हि'}
              </button>
            </div>

            <button
              type="button"
              onClick={() => {
                triggerHaptic('medium');
                openAddCustomer('customer');
              }}
              className="h-8 px-3 rounded-full lg-tint-brand text-white text-[11px] font-bold flex items-center gap-1 glass-sheen press-btn"
            >
              <Plus className="w-3.5 h-3.5 stroke-[2.6]" />
              <span>{t.addCustomerShort}</span>
            </button>
          </div>
        </div>
      </header>

      {/* Main Content — Instant GPU-composited tab transitions */}
      <main className="px-3.5 pt-1.5">
        {currentTab === 'home' && (
          <div key="tab-home" className="anim-view">
            <HomeView
              shop={shop}
              customers={customers}
              accountsForLookup={activeAccountList}
              transactions={transactions}
              totalReceivables={totalReceivables}
              totalPayables={totalPayables}
              todayCollected={todayCollected}
              todayGiven={todayGiven}
              onOpenTransaction={(type) => handleOpenTransaction(type)}
              onOpenReminders={() => setIsRemindersOpen(true)}
              onSelectCustomer={(c) => setActivePassbookCustomer(c)}
              onMarkReminded={markReminded}
            />
          </div>
        )}

        {currentTab === 'customers' && (
          <div key="tab-customers" className="anim-view">
            <CustomersView
              shop={shop}
              customers={customers}
              suppliers={suppliers}
              onSelectCustomer={(c) => setActivePassbookCustomer(c)}
              onOpenReceipt={(c) => setReceiptCustomer(c)}
              onOpenAddCustomer={openAddCustomer}
              onQuickEntry={(type, id) => handleOpenTransaction(type, id)}
              onToggleFavorite={toggleFavorite}
              onMarkReminded={markReminded}
              onOpenReminders={() => setIsRemindersOpen(true)}
            />
          </div>
        )}

        {currentTab === 'history' && (
          <div key="tab-history" className="anim-view">
            <HistoryView
              history={history}
              onUndoHistory={undoHistoryItem}
              onDeleteHistoryItem={deleteHistoryItem}
              onClearHistory={clearHistory}
            />
          </div>
        )}

        {currentTab === 'reports' && (
          <div key="tab-reports" className="anim-view">
            <ReportsView
              customers={customers}
              allAccounts={allAccounts}
              transactions={transactions}
              cashbook={cashbook}
              onSelectCustomer={(c) => setActivePassbookCustomer(c)}
              onAddCashbookEntry={addCashbookEntry}
              onDeleteCashbookEntry={handleDeleteCashbookEntry}
            />
          </div>
        )}

        {currentTab === 'settings' && (
          <div key="tab-settings" className="anim-view">
            <SettingsView onPinCreated={() => setIsUnlocked(true)} />
          </div>
        )}
      </main>

      {/* Floating iOS 26 Transparent Liquid Glass Scrubbing Tab Bar + Quick Add */}
      <GlassDock
        currentTab={currentTab}
        setTab={switchTab}
        onQuickAdd={() => handleOpenTransaction('diya')}
      />

      {/* Sheets & Modals */}
      <TransactionModal
        isOpen={txModal.isOpen}
        onClose={() => setTxModal({ isOpen: false, type: 'diya', preSelectedCustomerId: null, editingTransaction: null })}
        type={txModal.type}
        customers={activeAccountList}
        shop={shop}
        transactions={transactions}
        preSelectedCustomerId={txModal.preSelectedCustomerId}
        editingTransaction={txModal.editingTransaction}
        onAddTransaction={addTransaction}
        onUpdateTransaction={updateTransaction}
        onUpdateCustomer={updateCustomer}
        onOpenAddCustomer={() => {
          setTxModal({ isOpen: false, type: 'diya', preSelectedCustomerId: null, editingTransaction: null });
          openAddCustomer('customer');
        }}
      />

      <AddCustomerModal
        isOpen={customerSheet.isOpen}
        onClose={() => setCustomerSheet({ isOpen: false, editing: null, defaultType: 'customer' })}
        onAddCustomer={addCustomer}
        onUpdateCustomer={updateCustomer}
        editingCustomer={customerSheet.editing}
        defaultAccountType={customerSheet.defaultType}
        defaultCreditLimit={shop.defaultCreditLimit || 3000}
      />

      <RemindersModal
        isOpen={isRemindersOpen}
        onClose={() => setIsRemindersOpen(false)}
        customers={customers}
        shop={shop}
        onMarkReminded={markReminded}
      />

      <CustomerPassbookModal
        isOpen={Boolean(livePassbookCustomer)}
        onClose={() => setActivePassbookCustomer(null)}
        customer={livePassbookCustomer}
        shop={shop}
        transactions={transactions}
        onSettleAll={settleCustomerAccount}
        onDeleteTransaction={handleDeleteTransaction}
        onDeleteCustomer={handleDeleteCustomer}
        onArchiveCustomer={(id) => {
          archiveCustomer(id);
          showToast({ message: lang === 'hi' ? 'खाता आर्काइव हो गया' : 'Account archived', type: 'info' });
        }}
        onEditCustomer={openEditCustomer}
        onEditTransaction={(tx) => handleOpenTransaction(tx.type, tx.customerId, tx)}
        onQuickEntry={(type, id) => handleOpenTransaction(type, id)}
        onToggleFavorite={toggleFavorite}
        onMarkReminded={markReminded}
        onOpenReceipt={(c) => {
          setActivePassbookCustomer(null);
          setReceiptCustomer(c);
        }}
      />

      <ReceiptModal
        isOpen={Boolean(liveReceiptCustomer)}
        onClose={() => setReceiptCustomer(null)}
        customer={liveReceiptCustomer}
        shop={shop}
        transactions={transactions}
        onUpdateCustomer={updateCustomer}
        onUpdateShop={setupShop}
      />

      <GlassDialog
        isOpen={Boolean(dialogNotice)}
        onClose={() => setDialogNotice(null)}
        onConfirm={() => {
          if (dialogNotice?.action) dialogNotice.action();
          setDialogNotice(null);
        }}
        title={dialogNotice?.title}
        message={dialogNotice?.message}
        confirmText={t.addNewCustomer}
        cancelText={t.close}
        type="info"
      />
        </>
      )}
    </div>
  );
}
