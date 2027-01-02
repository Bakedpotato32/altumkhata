import React, { useState, useEffect, useRef, useCallback } from 'react';
import { Capacitor } from '@capacitor/core';
import { App as CapApp } from '@capacitor/app';
import {
  Plus,
  Eye,
  EyeOff,
  Sun,
  Moon,
  History,
  ShoppingBag,
  Truck,
  ArrowUpRight,
  ArrowDownLeft,
  UserPlus,
  PackagePlus,
  ClipboardPaste
} from 'lucide-react';
import { useKhata } from './context/KhataContext';
import { useLanguage } from './context/LanguageContext';
import { useTheme } from './context/ThemeContext';
import { useToast } from './components/GlassToast';
import { SplashScreen } from './components/SplashScreen';
import { OnboardingModal } from './components/OnboardingModal';
import { HomeView } from './components/HomeView';
import { SellView } from './components/SellView';
import { CustomersView } from './components/CustomersView';
import { HistoryView } from './components/HistoryView';
import { ReportsView } from './components/ReportsView';
import { SettingsView } from './components/SettingsView';
import { CustomerPassbookModal } from './components/CustomerPassbookModal';
import { TransactionModal } from './components/TransactionModal';
import { AddCustomerModal } from './components/AddCustomerModal';
import { CatalogItemModal } from './components/CatalogItemModal';
import { RemindersModal } from './components/RemindersModal';
import { ReceiptModal } from './components/ReceiptModal';
import { SaleReceiptSheet } from './components/SaleReceiptSheet';
import { GlassDock } from './components/GlassDock';
import { GlassDialog } from './components/GlassDialog';
import { GlassActionMenu } from './components/GlassActionMenu';
import { PinLockScreen } from './components/PinLockScreen';
import { triggerHaptic } from './utils/haptics';
import { handleTopBackPress } from './utils/backHandler';
import { MOTION_TIMING } from './utils/motion';

export function App() {
  const {
    shop,
    customers,
    suppliers,
    allAccounts,
    transactions,
    cashbook,
    catalog,
    sales,
    history,
    totalReceivables,
    totalPayables,
    todayCollected,
    todayGiven,
    todaySalesStats,
    lowStockItems,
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
    addCatalogItem,
    updateCatalogItem,
    adjustItemStock,
    deleteCatalogItem,
    restoreDeletedCatalogItem,
    loadStarterCatalog,
    createSale,
    recordSalePayment,
    deleteSale,
    restoreDeletedSale,
    undoHistoryItem,
    deleteHistoryItem,
    clearHistory
  } = useKhata();

  const { lang, toggleLanguage, t } = useLanguage();
  const { isDark, toggleTheme, hideBalances, toggleHideBalances } = useTheme();
  const { showToast } = useToast();
  const isHi = lang === 'hi';

  // Fast 0.92s Splash with guaranteed CSS fade-out unmount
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
  const [sellLaunch, setSellLaunch] = useState({
    subTab: 'pos',
    bulkMode: false,
    entryMode: 'single',
    catalogFilter: 'all',
    counter: 0
  });

  const switchTab = (nextTab) => {
    if (nextTab === currentTab) return;
    setCurrentTab(nextTab);
    window.scrollTo(0, 0);
  };

  const openSell = ({ subTab = 'pos', bulkMode = false, entryMode = 'single', catalogFilter = 'all' } = {}) => {
    setSellLaunch((prev) => ({
      subTab,
      bulkMode,
      entryMode,
      catalogFilter,
      counter: prev.counter + 1
    }));
    setCurrentTab('sell');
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
  const [quickCatalogOpen, setQuickCatalogOpen] = useState(false);
  const [quickMenuOpen, setQuickMenuOpen] = useState(false);
  const [isRemindersOpen, setIsRemindersOpen] = useState(false);
  const [activePassbookCustomer, setActivePassbookCustomer] = useState(null);
  const [receiptCustomer, setReceiptCustomer] = useState(null);
  const [homeSaleId, setHomeSaleId] = useState(null);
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
    quickMenuOpen,
    quickCatalogOpen,
    isRemindersOpen,
    homeSaleId,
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
      if (handleTopBackPress()) return;

      const s = stateRef.current;
      if (s.dialogNotice) return setDialogNotice(null);
      if (s.quickMenuOpen) return setQuickMenuOpen(false);
      if (s.quickCatalogOpen) return setQuickCatalogOpen(false);
      if (s.isRemindersOpen) return setIsRemindersOpen(false);
      if (s.homeSaleId) return setHomeSaleId(null);
      if (s.receiptCustomer) return setReceiptCustomer(null);
      if (s.txModal.isOpen) return setTxModal({ isOpen: false, type: 'diya', preSelectedCustomerId: null, editingTransaction: null });
      if (s.customerSheet.isOpen) return setCustomerSheet({ isOpen: false, editing: null, defaultType: 'customer' });
      if (s.activePassbookCustomer) return setActivePassbookCustomer(null);
      if (s.currentTab !== 'home') {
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
      message: `${snapshot.customer.name} ${isHi ? 'डिलीट हो गया' : 'deleted'}`,
      type: 'info',
      duration: 5000,
      actionLabel: t.undo,
      onAction: () => {
        restoreDeletedCustomer(snapshot);
        showToast({ message: isHi ? 'अकाउंट वापस आ गया!' : 'Account restored!', type: 'success' });
      }
    });
  };

  const handleDeleteTransaction = (txId) => {
    const snapshot = deleteTransaction(txId);
    if (!snapshot) return;
    showToast({
      message: isHi ? 'एंट्री डिलीट हो गई' : 'Entry deleted',
      type: 'info',
      duration: 5000,
      actionLabel: t.undo,
      onAction: () => {
        restoreDeletedTransaction(snapshot);
        showToast({ message: isHi ? 'एंट्री वापस आ गई!' : 'Entry restored!', type: 'success' });
      }
    });
  };

  const handleDeleteCashbookEntry = (id) => {
    const entry = deleteCashbookEntry(id);
    if (!entry) return;
    showToast({
      message: isHi ? 'एंट्री डिलीट हो गई' : 'Entry deleted',
      type: 'info',
      duration: 5000,
      actionLabel: t.undo,
      onAction: () => {
        restoreCashbookEntry(entry);
        showToast({ message: isHi ? 'एंट्री वापस आ गई!' : 'Entry restored!', type: 'success' });
      }
    });
  };

  const handleDeleteSaleFromHome = (saleId) => {
    const snap = deleteSale(saleId);
    if (!snap) return;
    showToast({
      message: `${snap.sale.invoiceNo} ${isHi ? 'डिलीट हो गया' : 'deleted'}`,
      type: 'info',
      duration: 5000,
      actionLabel: t.undo,
      onAction: () => {
        restoreDeletedSale(snap);
        showToast({ message: isHi ? 'बिल वापस आ गया!' : 'Invoice restored!', type: 'success' });
      }
    });
  };

  const livePassbookCustomer = activePassbookCustomer
    ? activeAccountList.find((c) => c.id === activePassbookCustomer.id) || null
    : null;

  const liveReceiptCustomer = receiptCustomer
    ? activeAccountList.find((c) => c.id === receiptCustomer.id) || null
    : null;

  const liveHomeSale = homeSaleId ? sales.find((s) => s.id === homeSaleId) || null : null;
  const isLocked = Boolean(shop.isConfigured && shop.pinEnabled && shop.pinCode && !isUnlocked);
  const undoableHistoryCount = history.filter((h) => h.canUndo && !h.undone).length;

  return (
    <div className="min-h-[100dvh] relative pb-dock-safe max-w-md mx-auto">
      {/* Static Multi-Hue Prismatic Poppy Aurora Background */}
      <div className="liquid-mesh-bg" />

      {/* Fast Splash Screen */}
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
          <OnboardingModal isOpen={!shop.isConfigured} onComplete={setupShop} />

          {/* Floating Scroll-Aware Poppy Liquid Glass Header */}
          <header className="sticky top-0 z-40 pt-safe px-3 pb-2">
            <div
              data-scrolled={isScrolled ? 'true' : 'false'}
              className="lg-header-pill rounded-[24px] px-2.5 py-2 flex items-center justify-between gap-2"
            >
              <div className="flex items-center gap-2 min-w-0">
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
                  <h1 className="font-extrabold text-ink text-[15px] tracking-[-0.02em] leading-tight truncate">
                    Altum<span className="bg-gradient-to-r from-indigo-600 via-fuchsia-500 to-orange-500 bg-clip-text text-transparent">Khata</span>
                  </h1>
                  <p className="text-[10.5px] font-medium text-ink-muted leading-tight truncate">
                    {shop.shopName || t.appSubtitle}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-1.5 shrink-0">
                {/* Grouped Utility Glass Capsule: History + Hide + Theme + Lang */}
                <div className="lg-capsule rounded-full p-0.5 flex items-center">
                  <button
                    type="button"
                    onClick={() => {
                      triggerHaptic('selection');
                      switchTab(currentTab === 'history' ? 'home' : 'history');
                    }}
                    title={t.historyTitle}
                    aria-label={t.historyTitle}
                    className={`relative w-7 h-7 rounded-full flex items-center justify-center press-btn ${
                      currentTab === 'history'
                        ? 'lg-pill-brand text-white'
                        : 'text-ink-secondary'
                    }`}
                  >
                    <History className="w-3.5 h-3.5" />
                    {undoableHistoryCount > 0 && currentTab !== 'history' && (
                      <span className="absolute top-1 right-1 w-1.5 h-1.5 rounded-full bg-fuchsia-500" />
                    )}
                  </button>

                  <span className="w-px h-3.5 bg-slate-500/18 dark:bg-white/15" aria-hidden="true" />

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
                  aria-label={t.addNewCustomer}
                  className="h-8 px-2 min-[400px]:px-2.5 rounded-full lg-tint-brand text-white text-[11px] font-bold flex items-center gap-1 glass-sheen press-btn"
                >
                  <Plus className="w-3.5 h-3.5 stroke-[2.6]" />
                  <span className="hidden min-[400px]:inline">{t.addCustomerShort}</span>
                </button>
              </div>
            </div>
          </header>

          {/* Main Content */}
          <main className="px-3.5 pt-1.5">
            {currentTab === 'home' && (
              <div key="tab-home" className="anim-view">
                <HomeView
                  shop={shop}
                  customers={customers}
                  accountsForLookup={activeAccountList}
                  transactions={transactions}
                  sales={sales}
                  todaySalesStats={todaySalesStats}
                  lowStockItems={lowStockItems}
                  totalReceivables={totalReceivables}
                  totalPayables={totalPayables}
                  todayCollected={todayCollected}
                  todayGiven={todayGiven}
                  onOpenTransaction={(type) => handleOpenTransaction(type)}
                  onOpenSell={openSell}
                  onOpenSaleReceipt={(sale) => setHomeSaleId(sale.id)}
                  onOpenReminders={() => setIsRemindersOpen(true)}
                  onSelectCustomer={(c) => setActivePassbookCustomer(c)}
                  onMarkReminded={markReminded}
                />
              </div>
            )}

            {currentTab === 'sell' && (
              <div key="tab-sell" className="anim-view">
                <SellView
                  shop={shop}
                  customers={activeAccountList}
                  catalog={catalog}
                  sales={sales}
                  initialSubTab={sellLaunch.subTab}
                  initialBulkMode={sellLaunch.bulkMode}
                  initialEntryMode={sellLaunch.entryMode}
                  initialCatalogFilter={sellLaunch.catalogFilter}
                  launchCounter={sellLaunch.counter}
                  onAddCatalogItem={addCatalogItem}
                  onUpdateCatalogItem={updateCatalogItem}
                  onAdjustItemStock={adjustItemStock}
                  onDeleteCatalogItem={deleteCatalogItem}
                  onRestoreCatalogItem={restoreDeletedCatalogItem}
                  onLoadStarterCatalog={loadStarterCatalog}
                  onCreateSale={createSale}
                  onRecordSalePayment={recordSalePayment}
                  onDeleteSale={deleteSale}
                  onRestoreSale={restoreDeletedSale}
                  onOpenAddCustomer={() => openAddCustomer('customer')}
                  onUpdateShop={setupShop}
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
                  sales={sales}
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

          {/* Floating Poppy Liquid Glass Dock + Quick Action Menu Orb */}
          <GlassDock
            currentTab={currentTab === 'history' ? 'home' : currentTab}
            setTab={switchTab}
            onQuickAdd={() => setQuickMenuOpen(true)}
          />

          {/* Quick Action Sheet triggered by floating + orb */}
          <GlassActionMenu
            isOpen={quickMenuOpen}
            onClose={() => setQuickMenuOpen(false)}
            title={isHi ? 'फटाफट क्या करना है?' : 'Quick Actions'}
            subtitle={isHi ? '1 टैप में बिल, थोक बिक्री या खाता एंट्री' : 'Jump straight into selling, bulk orders or khata'}
            actions={[
              {
                id: 'sell_smart',
                label: isHi ? 'स्मार्ट लिस्ट बिल (फ़ास्ट)' : 'Smart List Bill (Fast)',
                description: isHi ? 'लिखो: salt 1 packet 32 chini 2kg 119' : 'Type freely: salt 1 packet 32 chini 2kg 119',
                icon: ClipboardPaste,
                variant: 'violet',
                onClick: () => openSell({ subTab: 'pos', bulkMode: false, entryMode: 'smart' })
              },
              {
                id: 'sell_retail',
                label: isHi ? 'माल बेचें (रिटेल / वज़न)' : 'Sell Item (Retail / Weight)',
                description: isHi ? 'नाम, वज़न (g/kg/L/pcs) व रेट' : 'Name, weight, price & instant bill',
                icon: ShoppingBag,
                variant: 'cyan',
                onClick: () => openSell({ subTab: 'pos', bulkMode: false })
              },
              {
                id: 'sell_bulk',
                label: isHi ? 'थोक बिक्री (500kg / 1000kg+)' : 'Bulk Sale (500kg / 1000kg+)',
                description: isHi ? 'क्विंटल, टन, बोरी व होलसेल रेट' : 'Quintal, Ton, bags & wholesale rates',
                icon: Truck,
                variant: 'sunset',
                onClick: () => openSell({ subTab: 'pos', bulkMode: true })
              },
              {
                id: 'khata_diya',
                label: t.giveCredit,
                description: t.giveCreditSub,
                icon: ArrowUpRight,
                variant: 'danger',
                onClick: () => handleOpenTransaction('diya')
              },
              {
                id: 'khata_liya',
                label: t.receivePayment,
                description: t.receivePaymentSub,
                icon: ArrowDownLeft,
                variant: 'success',
                onClick: () => handleOpenTransaction('liya')
              },
              {
                id: 'new_item',
                label: isHi ? 'नया आइटम / स्टॉक जोड़ें' : 'Add Catalog Item / Stock',
                description: isHi ? 'बार-बार बेचने वाला सामान सेव करें' : 'Save prices, bulk rates & stock',
                icon: PackagePlus,
                variant: 'amber',
                onClick: () => setQuickCatalogOpen(true)
              },
              {
                id: 'new_customer',
                label: t.addNewCustomer,
                description: isHi ? 'नया ग्राहक या सप्लायर खाता' : 'Create customer or supplier account',
                icon: UserPlus,
                variant: 'violet',
                onClick: () => openAddCustomer('customer')
              }
            ]}
          />

          {/* Sheets & Modals */}
          <TransactionModal
            isOpen={txModal.isOpen}
            onClose={() => setTxModal({ isOpen: false, type: 'diya', preSelectedCustomerId: null, editingTransaction: null })}
            type={txModal.type}
            customers={activeAccountList}
            shop={shop}
            transactions={transactions}
            catalog={catalog}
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

          <CatalogItemModal
            isOpen={quickCatalogOpen}
            onClose={() => setQuickCatalogOpen(false)}
            onSave={(data) => {
              addCatalogItem(data);
              showToast({ message: t.saved, type: 'success' });
            }}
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
              showToast({ message: isHi ? 'खाता आर्काइव हो गया' : 'Account archived', type: 'info' });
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

          <SaleReceiptSheet
            isOpen={Boolean(liveHomeSale)}
            onClose={() => setHomeSaleId(null)}
            sale={liveHomeSale}
            shop={shop}
            onUpdateShop={setupShop}
            onCollectPayment={recordSalePayment}
            onDeleteSale={handleDeleteSaleFromHome}
            onNewSale={() => openSell({ subTab: 'pos', bulkMode: false })}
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
