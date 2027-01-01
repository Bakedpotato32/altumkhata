import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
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
import { pageVariants, springs } from './utils/motion';

const TAB_ORDER = ['home', 'customers', 'reports', 'settings'];

export function App() {
  const {
    shop,
    customers,
    suppliers,
    allAccounts,
    transactions,
    cashbook,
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
    restoreCashbookEntry
  } = useKhata();

  const { lang, toggleLanguage, t } = useLanguage();
  const { isDark, toggleTheme, hideBalances, toggleHideBalances } = useTheme();
  const { showToast } = useToast();

  // Snappy 1.15s Splash with Instant Skip
  const [showSplash, setShowSplash] = useState(true);
  const [isUnlocked, setIsUnlocked] = useState(false);
  useEffect(() => {
    const timer = setTimeout(() => setShowSplash(false), 1150);
    return () => clearTimeout(timer);
  }, []);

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
    window.scrollTo({ top: 0, behavior: 'smooth' });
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
      message: `${snapshot.customer.name} ${lang === 'hi' ? 'हटा दिया गया' : 'deleted'}`,
      type: 'info',
      duration: 5000,
      actionLabel: t.undo,
      onAction: () => {
        restoreDeletedCustomer(snapshot);
        showToast({ message: lang === 'hi' ? 'खाता वापस आ गया!' : 'Account restored!', type: 'success' });
      }
    });
  };

  const handleDeleteTransaction = (txId) => {
    const snapshot = deleteTransaction(txId);
    if (!snapshot) return;
    showToast({
      message: lang === 'hi' ? 'एंट्री हटा दी गई' : 'Entry deleted',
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
      message: lang === 'hi' ? 'एंट्री हटा दी गई' : 'Entry deleted',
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

  return (
    <div className="min-h-[100dvh] relative pb-dock-safe max-w-md mx-auto">
      {/* Ambient Liquid Mesh Aurora Background */}
      <div className="liquid-mesh-bg" />
      <div className="fixed inset-0 pointer-events-none overflow-hidden -z-10">
        <div className="absolute -top-10 -left-10 w-64 h-64 rounded-full bg-sky-400/20 blur-3xl animate-blob-1" />
        <div className="absolute top-1/3 -right-12 w-72 h-72 rounded-full bg-indigo-400/20 blur-3xl animate-blob-2" />
      </div>

      {/* Fast Liquid Glass Splash */}
      <AnimatePresence>
        {showSplash && <SplashScreen onSkip={() => setShowSplash(false)} />}
      </AnimatePresence>

      {/* 4-Digit Liquid Glass App Lock */}
      {!showSplash && shop.isConfigured && shop.pinEnabled && shop.pinCode && !isUnlocked && (
        <PinLockScreen
          mode="unlock"
          expectedPin={shop.pinCode}
          onUnlock={() => setIsUnlocked(true)}
        />
      )}

      {/* Onboarding Wizard */}
      <OnboardingModal isOpen={!shop.isConfigured} onComplete={setupShop} />

      {/* Sticky Scroll-Aware Liquid Glass Header */}
      <header
        className={`sticky top-0 z-40 pt-safe px-4 pb-2.5 transition-all duration-300 ${
          isScrolled ? 'lg-elevated border-x-0 border-t-0 rounded-b-3xl' : 'bg-transparent'
        }`}
      >
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2.5 min-w-0">
            {shop.logo ? (
              <img
                src={shop.logo}
                alt="Logo"
                className="w-10 h-10 rounded-2xl object-cover shadow-md border border-white/70 shrink-0"
              />
            ) : (
              <img
                src="/icon.svg"
                alt="AltumKhata"
                className="w-10 h-10 rounded-2xl object-cover shadow-md shadow-indigo-500/25 border border-white/60 shrink-0"
              />
            )}
            <div className="min-w-0">
              <div className="flex items-center gap-1.5">
                <h1 className="font-extrabold text-ink text-base tracking-tight truncate">
                  ALTUM<span className="text-blue-600">KHATA</span>
                </h1>
                <span className="px-1.5 py-0.5 rounded-md bg-blue-500/12 text-blue-600 text-[9px] font-extrabold tracking-wider shrink-0">
                  {t.proBadge}
                </span>
              </div>
              <p className="text-[11px] font-medium text-ink-muted truncate">
                {shop.shopName || t.appSubtitle}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            <motion.button
              type="button"
              whileTap={{ scale: 0.88 }}
              transition={springs.snappy}
              onClick={toggleHideBalances}
              title={hideBalances ? t.showBalances : t.hideBalances}
              className="w-8 h-8 rounded-full lg-pill flex items-center justify-center text-ink-secondary"
            >
              {hideBalances ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
            </motion.button>

            <motion.button
              type="button"
              whileTap={{ scale: 0.88 }}
              transition={springs.snappy}
              onClick={toggleTheme}
              title={t.appearance}
              className="w-8 h-8 rounded-full lg-pill flex items-center justify-center text-ink-secondary"
            >
              {isDark ? <Sun className="w-4 h-4 text-amber-400" /> : <Moon className="w-4 h-4" />}
            </motion.button>

            <motion.button
              type="button"
              whileTap={{ scale: 0.9 }}
              transition={springs.snappy}
              onClick={() => {
                triggerHaptic('selection');
                toggleLanguage();
              }}
              className="w-8 h-8 rounded-full lg-pill flex items-center justify-center text-ink font-extrabold text-[11px]"
            >
              {lang === 'hi' ? 'EN' : 'हि'}
            </motion.button>

            <motion.button
              type="button"
              whileTap={{ scale: 0.92 }}
              transition={springs.snappy}
              onClick={() => {
                triggerHaptic('medium');
                openAddCustomer('customer');
              }}
              className="h-8 px-2.5 rounded-full bg-gradient-to-r from-blue-600 to-indigo-600 text-white text-[11px] font-extrabold shadow-md shadow-blue-500/25 flex items-center gap-1 glass-sheen"
            >
              <Plus className="w-3.5 h-3.5 stroke-[2.6]" />
              <span>{t.addCustomerShort}</span>
            </motion.button>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="px-4 pt-1">
        <AnimatePresence mode="wait" custom={tabDirection}>
          {currentTab === 'home' && (
            <motion.div
              key="tab-home"
              custom={tabDirection}
              variants={pageVariants}
              initial="initial"
              animate="animate"
              exit="exit"
            >
              <HomeView
                shop={shop}
                customers={activeAccountList}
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
            </motion.div>
          )}

          {currentTab === 'customers' && (
            <motion.div
              key="tab-customers"
              custom={tabDirection}
              variants={pageVariants}
              initial="initial"
              animate="animate"
              exit="exit"
            >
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
            </motion.div>
          )}

          {currentTab === 'reports' && (
            <motion.div
              key="tab-reports"
              custom={tabDirection}
              variants={pageVariants}
              initial="initial"
              animate="animate"
              exit="exit"
            >
              <ReportsView
                customers={customers}
                allAccounts={allAccounts}
                transactions={transactions}
                cashbook={cashbook}
                onSelectCustomer={(c) => setActivePassbookCustomer(c)}
                onAddCashbookEntry={addCashbookEntry}
                onDeleteCashbookEntry={handleDeleteCashbookEntry}
              />
            </motion.div>
          )}

          {currentTab === 'settings' && (
            <motion.div
              key="tab-settings"
              custom={tabDirection}
              variants={pageVariants}
              initial="initial"
              animate="animate"
              exit="exit"
            >
              <SettingsView />
            </motion.div>
          )}
        </AnimatePresence>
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
        isOpen={Boolean(receiptCustomer)}
        onClose={() => setReceiptCustomer(null)}
        customer={receiptCustomer}
        shop={shop}
        transactions={transactions}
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
    </div>
  );
}
