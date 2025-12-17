import React, { useState, useEffect, useMemo, useRef } from 'react';
import { initializeApp } from 'firebase/app';
import {
  getAuth,
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  onAuthStateChanged,
  signOut,
  sendPasswordResetEmail,
} from 'firebase/auth';
import {
  getFirestore,
  collection,
  doc,
  onSnapshot,
  writeBatch,
  updateDoc,
  increment,
  deleteDoc,
  addDoc,
  serverTimestamp,
  getDocs,
  query,
  orderBy,
  limit,
  where,
} from 'firebase/firestore';
import { getStorage, ref, uploadBytes, getDownloadURL } from 'firebase/storage';
import {
  Save,
  FileDown,
  Upload,
  AlertCircle,
  CheckCircle,
  Search,
  Plus,
  Minus,
  History,
  Truck,
  Package,
  Filter,
  BarChart2,
  Calendar,
  LogOut,
  Lock,
  UserPlus,
  Copy,
  RefreshCw,
  MousePointerClick,
  ArrowUpDown,
  Camera,
  Image as ImageIcon, // 画像アイコン
} from 'lucide-react';

// ■■■ 【重要】Firebase設定 ■■■
const firebaseConfig = {
  apiKey: 'AIzaSyCgxhcKlWFL1j5r0FEs6VZaUImjqJp_OQk',
  authDomain: 'setsuphone-pro.firebaseapp.com',
  projectId: 'setsuphone-pro',
  storageBucket: 'setsuphone-pro.firebasestorage.app',
  messagingSenderId: '685102267390',
  appId: '1:685102267390:web:1025286025ee46b8ca9eaf',
};

// Firebase & Auth & Storage 初期化
const app = initializeApp(firebaseConfig);
const db = getFirestore(app);
const auth = getAuth(app);
const storage = getStorage(app);

// --- スタイル定義 ---
const cssStyles = `
  .app-container { font-family: -apple-system, sans-serif; display: flex; flex-direction: column; height: 100vh; background: #f5f5f7; color: #333; }
  .header { padding: 15px 20px; background: #007aff; color: white; display: flex; justify-content: space-between; align-items: center; box-shadow: 0 2px 5px rgba(0,0,0,0.1); z-index: 100; }
  .header h1 { font-size: 1.2rem; margin: 0; }
  .logout-btn { background: rgba(255,255,255,0.2); border: none; color: white; padding: 5px 10px; border-radius: 5px; cursor: pointer; display: flex; align-items: center; gap: 5px; font-size: 0.8rem; }
   
  .main-content { flex: 1; display: flex; flex-direction: column; overflow: hidden; position: relative; }
  .list-area { flex: 1; overflow-y: auto; padding: 10px; padding-bottom: 80px; -webkit-overflow-scrolling: touch; }
   
  /* 商品カード */
  .product-card { background: white; border-radius: 10px; padding: 10px; margin-bottom: 10px; box-shadow: 0 1px 3px rgba(0,0,0,0.05); display: flex; align-items: center; gap: 10px; transition: all 0.2s; border-left: 5px solid transparent; position: relative; z-index: 1; cursor: pointer; }
  .product-card:active { transform: scale(0.98); background: #fafafa; }
  .product-card.low-stock { background: #fff0f0; border-left-color: #ff3b30; } 
  
  /* 画像エリア */
  .product-img-area {
    width: 60px; height: 60px;
    background: #eee;
    border-radius: 8px;
    display: flex; flex-direction: column;
    align-items: center; justify-content: center;
    overflow: hidden;
    flex-shrink: 0;
    position: relative;
    border: 1px solid #ddd;
  }
  .product-img { width: 100%; height: 100%; object-fit: cover; }
  .camera-overlay {
    position: absolute; bottom: 0; right: 0; left: 0; top: 0;
    background: rgba(0,0,0,0.05);
    display: flex; align-items: center; justify-content: center;
    color: #666;
    opacity: 0; transition: opacity 0.2s;
  }
  .product-img-area:active .camera-overlay { opacity: 1; background: rgba(0,0,0,0.3); color: white; }

  .click-hint { position: absolute; top: 5px; right: 5px; font-size: 0.7rem; color: #007aff; background: rgba(0,122,255,0.1); padding: 2px 6px; border-radius: 4px; display: flex; gap: 2px; align-items: center; pointer-events: none; }
  .product-info { flex: 1; pointer-events: none; overflow: hidden; } 
  .product-info h3 { margin: 0 0 3px 0; font-size: 0.95rem; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
  .product-meta { font-size: 0.75rem; color: #666; display: flex; gap: 8px; }
  .category-tag { background: #eee; padding: 2px 6px; border-radius: 4px; font-size: 0.7rem; }
  .stock-controls { display: flex; align-items: center; gap: 10px; background: #f0f0f5; padding: 4px; border-radius: 20px; z-index: 2; pointer-events: auto; }
  .btn-circle { width: 36px; height: 36px; border-radius: 50%; background: white; color: #007aff; border: 1px solid #ddd; font-size: 1.2rem; display: flex; align-items: center; justify-content: center; cursor: pointer; user-select: none; }
  .btn-circle:active { background: #e0e0e0; transform: scale(0.95); }
  .stock-display { font-size: 1.2rem; font-weight: bold; width: 30px; text-align: center; }
  .stock-display.alert { color: #ff3b30; }

  .control-panel { background: white; border-top: 1px solid #ddd; padding: 15px; display: flex; flex-direction: column; gap: 10px; box-shadow: 0 -2px 10px rgba(0,0,0,0.05); z-index: 10; }
  .panel-row { display: flex; gap: 10px; }
  .btn-action { flex: 1; padding: 12px; border-radius: 8px; border: none; font-size: 0.95rem; font-weight: 600; cursor: pointer; display: flex; align-items: center; justify-content: center; gap: 6px; }
  .btn-blue { background-color: #007aff; color: white; }
  .btn-green { background-color: #34c759; color: white; }
  .btn-outline { background: white; border: 1px solid #ddd; color: #333; }
  .filter-sort-row { display: flex; gap: 10px; margin-bottom: 5px; }
  .custom-select { padding: 10px; border-radius: 8px; border: 1px solid #ddd; font-size: 0.95rem; background: white; }
   
  .modal-overlay { position: fixed; top: 0; left: 0; right: 0; bottom: 0; background: rgba(0,0,0,0.5); display: flex; justify-content: center; align-items: center; z-index: 1000; }
  .modal-content { background: white; width: 95%; max-width: 900px; height: 90vh; border-radius: 15px; display: flex; flex-direction: column; overflow: hidden; }
  .modal-header { padding: 15px; border-bottom: 1px solid #eee; display: flex; justify-content: space-between; align-items: center; background: #f9f9f9; font-weight: bold; }
  .modal-body { flex: 1; display: flex; overflow: hidden; }

  .history-sidebar { width: 250px; background: #f5f5f7; border-right: 1px solid #ddd; padding: 15px; overflow-y: auto; display: flex; flex-direction: column; gap: 20px; }
  .history-main { flex: 1; padding: 20px; overflow-y: auto; background: white; }

  /* ★履歴カード用スタイル (カード化) */
  .history-item { 
    background: white; 
    border-radius: 10px; 
    padding: 12px; 
    margin-bottom: 10px; 
    box-shadow: 0 1px 3px rgba(0,0,0,0.05); 
    border: 1px solid #f0f0f0;
    display: flex; 
    justify-content: space-between; 
    align-items: center; 
    gap: 12px;
  }
  .history-type-badge { font-size: 0.7rem; padding: 2px 6px; border-radius: 4px; color: white; margin-right: 5px; }
  .badge-import { background: #007aff; }
  .badge-manual { background: #ff9500; }
  /* 履歴用のサムネイル */
  .history-thumb { width: 44px; height: 44px; border-radius: 6px; background: #eee; object-fit: cover; border: 1px solid #ddd; flex-shrink: 0; }
  .history-thumb-placeholder { width: 44px; height: 44px; border-radius: 6px; background: #f5f5f7; display: flex; align-items: center; justify-content: center; border: 1px solid #ddd; flex-shrink: 0; }

  /* グラフ関連 */
  .chart-container { display: flex; height: 320px; padding: 10px; border: 1px solid #eee; border-radius: 8px; background: #fafafa; }
  .chart-y-axis { width: 30px; display: flex; flex-direction: column; justify-content: space-between; border-right: 1px dashed #ddd; padding-right: 5px; margin-right: 5px; font-size: 0.7rem; color: #888; text-align: right; }
  .chart-plot-area { flex: 1; overflow-x: auto; display: flex; align-items: flex-end; gap: 15px; padding-bottom: 10px; padding-top: 20px; }
  .chart-date-group { display: flex; flex-direction: column; align-items: center; min-width: 40px; flex-shrink: 0; }
  .chart-bars-row { display: flex; align-items: flex-end; gap: 2px; height: 250px; }
  .bar-delivery { width: 14px; background: #007aff; border-radius: 3px 3px 0 0; transition: height 0.3s; position: relative; min-height: 0px; }
  .bar-label-top { position: absolute; top: -18px; left: 50%; transform: translateX(-50%); font-size: 0.7rem; font-weight: bold; color: #007aff; }
  .bar-stock { width: 14px; background: #ccc; border-radius: 3px 3px 0 0; transition: height 0.3s; position: relative; min-height: 0px; }
  .bar-label-stock { position: absolute; top: -18px; left: 50%; transform: translateX(-50%); font-size: 0.65rem; color: #888; }
  .chart-x-label { font-size: 0.7rem; color: #555; margin-top: 8px; text-align: center; line-height: 1.2; }
  .chart-x-label .day-we { font-size: 0.65rem; color: #888; }

  .login-container { display: flex; flex-direction: column; justify-content: center; align-items: center; height: 100vh; background: #f5f5f7; padding: 20px; }
  .login-box { background: white; padding: 30px; border-radius: 15px; box-shadow: 0 4px 15px rgba(0,0,0,0.1); width: 100%; max-width: 400px; }
  .login-header { text-align: center; margin-bottom: 20px; }
  .login-input-group { margin-bottom: 15px; }
  .login-input { width: 100%; padding: 12px; border: 1px solid #ddd; border-radius: 8px; font-size: 1rem; box-sizing: border-box; }
  .tab-switch { display: flex; margin-bottom: 20px; background: #eee; padding: 4px; border-radius: 8px; }
  .tab-item { flex: 1; text-align: center; padding: 8px; cursor: pointer; border-radius: 6px; font-size: 0.9rem; }
  .tab-item.active { background: white; font-weight: bold; shadow: 0 1px 3px rgba(0,0,0,0.1); }
  .generated-pass-area { background: #f0f9ff; padding: 10px; border-radius: 8px; margin-bottom: 15px; border: 1px solid #bae6fd; display: flex; justify-content: space-between; align-items: center; }

  @media (max-width: 768px) {
    .modal-body { flex-direction: column; }
    .history-sidebar { width: 100%; height: auto; max-height: 180px; border-right: none; border-bottom: 1px solid #ddd; }
  }
`;

const resizeImage = (file) => {
  return new Promise((resolve) => {
    const img = document.createElement('img');
    const reader = new FileReader();
    reader.onload = (e) => {
      img.src = e.target.result;
      img.onload = () => {
        const canvas = document.createElement('canvas');
        const ctx = canvas.getContext('2d');
        const maxWidth = 800;
        const scale = maxWidth / img.width;
        if (scale >= 1) {
          resolve(file);
          return;
        }
        canvas.width = maxWidth;
        canvas.height = img.height * scale;
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        canvas.toBlob(
          (blob) => {
            resolve(blob);
          },
          'image/jpeg',
          0.8
        );
      };
    };
    reader.readAsDataURL(file);
  });
};

const InventoryApp = () => {
  const [user, setUser] = useState(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [isRegisterMode, setIsRegisterMode] = useState(false);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loginMsg, setLoginMsg] = useState('');

  const [products, setProducts] = useState([]);
  const [filterVendor, setFilterVendor] = useState('ALL');
  const [sortOrder, setSortOrder] = useState('NAME');
  const [statusMsg, setStatusMsg] = useState('');
  const [showAnalysis, setShowAnalysis] = useState(false);
  const [showHistory, setShowHistory] = useState(false);
  const [analysisData, setAnalysisData] = useState({
    newItems: [],
    obsoleteItems: [],
    historyData: [],
  });
  const [historyRecords, setHistoryRecords] = useState([]);
  const [selectedNew, setSelectedNew] = useState({});
  const [selectedObsolete, setSelectedObsolete] = useState({});
  const [viewMode, setViewMode] = useState('list');
  const [histFilterVendor, setHistFilterVendor] = useState({});
  const [itemSearch, setItemSearch] = useState('');

  const fileInputRef = useRef(null);
  const [uploadTargetId, setUploadTargetId] = useState(null);
  // --- Effects ---
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (currentUser) => {
      setUser(currentUser);
      setAuthLoading(false);
    });
    return () => unsubscribe();
  }, []);

  useEffect(() => {
    if (!user) return;
    const unsubscribe = onSnapshot(collection(db, 'products'), (snapshot) => {
      const loaded = snapshot.docs.map((doc) => ({
        id: doc.id,
        ...doc.data(),
      }));
      setProducts(loaded);
    });
    return () => unsubscribe();
  }, [user]);

  // --- データ加工 (useMemo) ---
  const processedHistory = useMemo(() => {
    if (!historyRecords.length) return { list: [], graph: [], maxQty: 10 };

    const filtered = historyRecords.filter((rec) => {
      const hasVendorFilter = Object.values(histFilterVendor).some(
        (v) => v === true
      );
      if (
        hasVendorFilter &&
        !histFilterVendor[rec.vendor] &&
        rec.type === 'IMPORT'
      )
        return false;
      if (itemSearch && !rec.productName.includes(itemSearch)) return false;
      return true;
    });

    const graphMap = new Map();
    filtered
      .filter((r) => r.type === 'IMPORT')
      .forEach((rec) => {
        const key = rec.displayDate;
        const current = graphMap.get(key) || { qty: 0, stock: null };
        current.qty += rec.quantity || 0;
        if (
          current.stock === null &&
          rec.stockBefore !== undefined &&
          rec.stockBefore !== '?'
        ) {
          current.stock = Number(rec.stockBefore);
        }
        graphMap.set(key, current);
      });

    const weekDays = ['日', '月', '火', '水', '木', '金', '土'];
    const graph = Array.from(graphMap.entries())
      .map(([date, data]) => {
        const dateObj = new Date(date);
        const mm = dateObj.getMonth() + 1;
        const dd = dateObj.getDate();
        const wd = weekDays[dateObj.getDay()];
        const labelDate = `${mm}/${dd}`;
        const labelWd = `(${wd})`;
        return {
          date,
          labelDate,
          labelWd,
          qty: data.qty,
          stock: data.stock ?? 0,
        };
      })
      .sort((a, b) => a.date.localeCompare(b.date));

    const maxVal = Math.max(...graph.map((d) => Math.max(d.qty, d.stock)), 10);
    const scaleMax = Math.ceil(maxVal / 5) * 5;

    return { list: filtered, graph, maxQty: scaleMax };
  }, [historyRecords, histFilterVendor, itemSearch]);

  // --- アクション関数定義 ---
  const handleLogin = async (e) => {
    e.preventDefault();
    try {
      await signInWithEmailAndPassword(auth, email, password);
    } catch (error) {
      setLoginMsg('ログイン失敗: メールまたはパスワードが違います');
    }
  };

  const handleRegister = async (e) => {
    e.preventDefault();
    if (password.length < 6) {
      setLoginMsg('パスワードは6文字以上必要です');
      return;
    }
    try {
      await createUserWithEmailAndPassword(auth, email, password);
      alert('登録完了！自動的にログインしました。');
    } catch (error) {
      setLoginMsg('登録エラーが発生しました');
    }
  };

  const handleResetPassword = async () => {
    if (!email) {
      setLoginMsg('メールアドレスを入力してください');
      return;
    }
    try {
      await sendPasswordResetEmail(auth, email);
      alert('パスワード再設定メールを送信しました！');
    } catch (error) {
      setLoginMsg('メール送信に失敗しました');
    }
  };

  const generateRandomPassword = () => {
    const chars = 'abcdefghijklmnopqrstuvwxyz0123456789';
    let pass = '';
    for (let i = 0; i < 8; i++)
      pass += chars[Math.floor(Math.random() * chars.length)];
    setPassword(pass);
  };

  const copyCredentials = () => {
    const text = `【Stock Sync Pro ログイン情報】\nID: ${email}\nPass: ${password}`;
    navigator.clipboard.writeText(text);
    setLoginMsg('情報をクリップボードにコピーしました！');
  };

  const fetchCombinedHistory = async (targetProductName = null) => {
    try {
      setStatusMsg('履歴データを取得中...');
      let qImport, qManual;
      if (targetProductName) {
        qImport = query(
          collection(db, 'order_history'),
          where('productName', '==', targetProductName)
        );
        qManual = query(
          collection(db, 'inventory_logs'),
          where('productName', '==', targetProductName)
        );
      } else {
        qImport = query(
          collection(db, 'order_history'),
          orderBy('date', 'desc'),
          limit(300)
        );
        qManual = query(
          collection(db, 'inventory_logs'),
          orderBy('timestamp', 'desc'),
          limit(300)
        );
      }

      const snapImport = await getDocs(qImport);
      const imports = snapImport.docs.map((doc) => ({
        id: doc.id,
        type: 'IMPORT',
        ...doc.data(),
        displayDate: doc.data().date,
      }));

      const snapManual = await getDocs(qManual);
      const manuals = snapManual.docs.map((doc) => {
        const data = doc.data();
        const dateObj = data.timestamp ? data.timestamp.toDate() : new Date();
        const yyyy = dateObj.getFullYear();
        const mm = String(dateObj.getMonth() + 1).padStart(2, '0');
        const dd = String(dateObj.getDate()).padStart(2, '0');
        return {
          id: doc.id,
          type: 'MANUAL',
          productName: data.productName,
          quantity: data.changeAmount,
          vendor: data.vendor,
          category: '手動調整',
          stockBefore: '?',
          ...data,
          displayDate: `${yyyy}-${mm}-${dd}`,
        };
      });

      const combined = [...imports, ...manuals].sort((a, b) => {
        if (a.displayDate === b.displayDate) return b.id.localeCompare(a.id);
        return b.displayDate.localeCompare(a.displayDate);
      });

      setHistoryRecords(combined);

      if (targetProductName) {
        setItemSearch(targetProductName);
        setHistFilterVendor({});
        setViewMode('graph');
      } else {
        const uniqueVendors = new Set(
          combined.map((r) => r.vendor).filter(Boolean)
        );
        const newFilterV = {};
        uniqueVendors.forEach((v) => (newFilterV[v] = true));
        setHistFilterVendor(newFilterV);
        setViewMode('list');
      }
      setShowHistory(true);
      setStatusMsg('');
    } catch (e) {
      alert('履歴の読み込みに失敗しました');
      setStatusMsg('');
    }
  };

  const handleCardClick = (productName) => {
    fetchCombinedHistory(productName);
  };

  const generateOrderText = () => {
    const targets = products.filter(
      (p) => filterVendor === 'ALL' || p.vendor === filterVendor
    );
    const textLines = targets
      .map((p) => {
        const usage = p.dailyUsage || 1;
        const required = Math.ceil(usage * 3);
        const orderQty = required - (p.currentStock || 0);
        return orderQty > 0 ? `${p.name}: ${orderQty}` : null;
      })
      .filter(Boolean);

    if (textLines.length === 0) {
      alert('発注推奨の商品はありません');
      return;
    }
    const header =
      filterVendor === 'ALL' ? '【発注書】' : `【${filterVendor} 御中】発注書`;
    const fullText = `${header}\n\n${textLines.join(
      '\n'
    )}\n\nよろしくお願いいたします。`;
    navigator.clipboard.writeText(fullText);
    alert('発注リストをコピーしました！');
  };

  const updateStock = async (product, delta, e) => {
    e.stopPropagation();
    const ref = doc(db, 'products', product.id);
    const currentStock = product.currentStock || 0;
    await updateDoc(ref, {
      currentStock: increment(delta),
      updatedAt: serverTimestamp(),
    });
    await addDoc(collection(db, 'inventory_logs'), {
      productId: product.id,
      productName: product.name,
      changeAmount: delta,
      vendor: product.vendor,
      actionType: 'MANUAL',
      user: user.email,
      timestamp: serverTimestamp(),
      stockBefore: currentStock,
    });
  };

  const handleImageAreaClick = (productId, e) => {
    e.stopPropagation();
    setUploadTargetId(productId);
    if (fileInputRef.current) fileInputRef.current.click();
  };

  const handleFileSelect = async (e) => {
    const file = e.target.files[0];
    if (!file || !uploadTargetId) return;
    try {
      setStatusMsg('画像を圧縮して送信中...');
      const resizedBlob = await resizeImage(file);
      const storageRef = ref(
        storage,
        `product_images/${uploadTargetId}/${Date.now()}_${file.name}`
      );
      await uploadBytes(storageRef, resizedBlob);
      const downloadURL = await getDownloadURL(storageRef);
      await updateDoc(doc(db, 'products', uploadTargetId), {
        imageUrl: downloadURL,
        updatedAt: serverTimestamp(),
      });
      setStatusMsg('画像保存完了！');
    } catch (error) {
      alert('画像のアップロードに失敗しました。');
      setStatusMsg('');
    }
    e.target.value = '';
  };

  const handleFileUpload = (event) => {
    const file = event.target.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (e) => analyzeCSV(e.target.result);
    reader.readAsText(file, 'Shift_JIS');
    event.target.value = '';
  };

  const analyzeCSV = (csvText) => {
    const lines = csvText.split(/\r\n|\n/);
    const headers = lines[0].split(',').map((h) => h.replace(/"/g, '').trim());
    const idxProduct = headers.indexOf('商品名');
    const idxVendor = headers.indexOf('取引先名称');
    const idxQty = headers.indexOf('数量');
    const idxDate = headers.findIndex(
      (h) => h.includes('日') || h.includes('Date')
    );
    if (idxProduct === -1) {
      alert('CSVエラー: 商品名列が必要です');
      return;
    }

    const mergedHistoryMap = new Map();
    const csvProducts = new Map();
    const currentStockMap = new Map();
    products.forEach((p) => currentStockMap.set(p.name, p.currentStock || 0));

    for (let i = 1; i < lines.length; i++) {
      const row = lines[i].split(',').map((c) => c.replace(/"/g, '').trim());
      if (row.length < headers.length) continue;
      const pName = row[idxProduct];
      const vendor = idxVendor !== -1 ? row[idxVendor] : '不明';
      const qty = idxQty !== -1 ? parseFloat(row[idxQty]) || 0 : 0;
      const dateVal =
        idxDate !== -1 ? row[idxDate] : new Date().toISOString().split('T')[0];
      if (pName) {
        if (!csvProducts.has(pName))
          csvProducts.set(pName, { name: pName, vendor });
        const uniqueKey = `${dateVal}_${pName}_${vendor}`;
        if (mergedHistoryMap.has(uniqueKey))
          mergedHistoryMap.get(uniqueKey).quantity += qty;
        else {
          mergedHistoryMap.set(uniqueKey, {
            productName: pName,
            quantity: qty,
            vendor,
            date: dateVal,
            stockBefore: currentStockMap.get(pName) ?? 0,
            importedAt: serverTimestamp(),
          });
        }
      }
    }
    const newItems = [];
    const currentProductNames = new Set(products.map((p) => p.name));
    csvProducts.forEach((val, key) => {
      if (!currentProductNames.has(key)) newItems.push(val);
    });
    const obsoleteItems = products.filter((p) => !csvProducts.has(p.name));
    setAnalysisData({
      newItems,
      obsoleteItems,
      historyData: Array.from(mergedHistoryMap.values()),
    });
    const initNew = {};
    newItems.forEach((i) => (initNew[i.name] = true));
    setSelectedNew(initNew);
    const initObs = {};
    obsoleteItems.forEach((i) => (initObs[i.id] = true));
    setSelectedObsolete(initObs);
    setShowAnalysis(true);
  };

  const executeChanges = async () => {
    const batch = writeBatch(db);
    let count = 0;
    analysisData.newItems.forEach((item) => {
      if (selectedNew[item.name]) {
        batch.set(doc(db, 'products', item.name), {
          name: item.name,
          vendor: item.vendor,
          currentStock: 0,
          dailyUsage: 1,
          updatedAt: serverTimestamp(),
        });
        count++;
      }
    });
    analysisData.obsoleteItems.forEach((item) => {
      if (selectedObsolete[item.id]) {
        batch.delete(doc(db, 'products', item.id));
        count++;
      }
    });
    try {
      await batch.commit();
      analysisData.historyData.slice(0, 100).forEach(async (h) => {
        await addDoc(collection(db, 'order_history'), h);
      });
      setStatusMsg(`${count}件更新完了`);
      setShowAnalysis(false);
      setTimeout(() => setStatusMsg(''), 3000);
    } catch (e) {
      alert('更新エラー');
    }
  };

  const vendors = Array.from(new Set(products.map((p) => p.vendor))).filter(
    Boolean
  );
  const visibleProducts = useMemo(() => {
    let filtered = products.filter(
      (p) => filterVendor === 'ALL' || p.vendor === filterVendor
    );
    switch (sortOrder) {
      case 'UPDATED':
        return filtered.sort(
          (a, b) => (b.updatedAt?.seconds || 0) - (a.updatedAt?.seconds || 0)
        );
      case 'FREQ':
        return filtered.sort(
          (a, b) => (b.dailyUsage || 0) - (a.dailyUsage || 0)
        );
      case 'NAME':
      default:
        return filtered.sort((a, b) => a.name.localeCompare(b.name));
    }
  }, [products, filterVendor, sortOrder]);

  if (authLoading) return <div className="login-container">Loading...</div>;
  if (!user) {
    return (
      <>
        <style>{cssStyles}</style>
        <div className="login-container">
          <div className="login-box">
            <div className="login-header">
              <h1 style={{ color: '#007aff', margin: 0 }}>Stock Sync Pro</h1>
              <div style={{ color: '#666', fontSize: '0.9rem' }}>
                業務用在庫管理システム
              </div>
            </div>
            <div className="tab-switch">
              <div
                className={`tab-item ${!isRegisterMode ? 'active' : ''}`}
                onClick={() => {
                  setIsRegisterMode(false);
                  setLoginMsg('');
                }}
              >
                <Lock size={14} style={{ verticalAlign: 'middle' }} /> ログイン
              </div>
              <div
                className={`tab-item ${isRegisterMode ? 'active' : ''}`}
                onClick={() => {
                  setIsRegisterMode(true);
                  setLoginMsg('');
                }}
              >
                <UserPlus size={14} style={{ verticalAlign: 'middle' }} />{' '}
                新規登録
              </div>
            </div>
            <form onSubmit={isRegisterMode ? handleRegister : handleLogin}>
              <div className="login-input-group">
                <input
                  type="email"
                  className="login-input"
                  placeholder="メールアドレス (ID)"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                />
              </div>
              {isRegisterMode && (
                <div style={{ textAlign: 'right', marginBottom: '5px' }}>
                  <button
                    type="button"
                    onClick={generateRandomPassword}
                    style={{
                      background: 'none',
                      border: 'none',
                      color: '#007aff',
                      fontSize: '0.8rem',
                      cursor: 'pointer',
                      display: 'flex',
                      alignItems: 'center',
                      gap: '3px',
                      marginLeft: 'auto',
                    }}
                  >
                    <RefreshCw size={12} /> ランダムパスワード生成
                  </button>
                </div>
              )}
              <div className="login-input-group">
                <input
                  type="text"
                  className="login-input"
                  placeholder="パスワード"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                  style={{ fontFamily: 'monospace' }}
                />
              </div>
              {isRegisterMode && email && password && (
                <div className="generated-pass-area">
                  <div style={{ fontSize: '0.8rem', color: '#005580' }}>
                    <CheckCircle size={12} /> 登録前に情報をコピー
                  </div>
                  <button
                    type="button"
                    onClick={copyCredentials}
                    style={{
                      background: 'white',
                      border: '1px solid #bae6fd',
                      padding: '4px 8px',
                      borderRadius: '4px',
                      cursor: 'pointer',
                      color: '#007aff',
                      display: 'flex',
                      alignItems: 'center',
                      gap: '4px',
                      fontSize: '0.8rem',
                    }}
                  >
                    <Copy size={12} /> コピー
                  </button>
                </div>
              )}
              <div
                style={{
                  color: '#ff3b30',
                  fontSize: '0.85rem',
                  marginBottom: '15px',
                  textAlign: 'center',
                  minHeight: '20px',
                }}
              >
                {loginMsg}
              </div>
              <button
                type="submit"
                className={`btn-action ${
                  isRegisterMode ? 'btn-green' : 'btn-blue'
                }`}
              >
                {isRegisterMode ? (
                  <>
                    <UserPlus size={16} /> スタッフ登録して開始
                  </>
                ) : (
                  <>
                    <Lock size={16} /> ログイン
                  </>
                )}
              </button>
              {!isRegisterMode && (
                <div style={{ marginTop: '15px', textAlign: 'center' }}>
                  <button
                    type="button"
                    onClick={handleResetPassword}
                    style={{
                      background: 'none',
                      border: 'none',
                      color: '#666',
                      fontSize: '0.8rem',
                      textDecoration: 'underline',
                      cursor: 'pointer',
                    }}
                  >
                    パスワードを忘れた場合
                  </button>
                </div>
              )}
            </form>
          </div>
        </div>
      </>
    );
  }

  return (
    <>
      <style>{cssStyles}</style>
      <div className="app-container">
        <header className="header">
          <h1>Stock Sync Pro</h1>
          <div style={{ display: 'flex', gap: '10px', alignItems: 'center' }}>
            <div className="status-badge">{statusMsg || user.email}</div>
            <button className="logout-btn" onClick={() => signOut(auth)}>
              <LogOut size={14} /> ログアウト
            </button>
          </div>
        </header>

        <div className="main-content">
          <div className="list-area">
            {visibleProducts.map((p) => {
              const isLowStock = (p.currentStock || 0) <= 3;
              return (
                <div
                  key={p.id}
                  className={`product-card ${isLowStock ? 'low-stock' : ''}`}
                  onClick={() => handleCardClick(p.name)}
                >
                  <div className="click-hint">
                    <MousePointerClick size={12} /> 詳細
                  </div>
                  <div
                    className="product-img-area"
                    onClick={(e) => handleImageAreaClick(p.id, e)}
                  >
                    {p.imageUrl ? (
                      <img
                        src={p.imageUrl}
                        alt={p.name}
                        className="product-img"
                      />
                    ) : (
                      <ImageIcon size={24} color="#ccc" />
                    )}
                    <div className="camera-overlay">
                      <Camera size={20} />
                    </div>
                  </div>
                  <div className="product-info">
                    <h3>
                      {p.name}{' '}
                      {isLowStock && (
                        <span
                          style={{
                            color: '#ff3b30',
                            fontSize: '0.7rem',
                            marginLeft: '5px',
                          }}
                        >
                          ● 残少
                        </span>
                      )}
                    </h3>
                    <div className="product-meta">
                      <span className="category-tag">{p.vendor}</span>
                    </div>
                  </div>
                  <div className="stock-controls">
                    <div
                      className="btn-circle"
                      onClick={(e) => updateStock(p, -1, e)}
                    >
                      <Minus size={20} />
                    </div>
                    <div
                      className={`stock-display ${isLowStock ? 'alert' : ''}`}
                    >
                      {p.currentStock || 0}
                    </div>
                    <div
                      className="btn-circle"
                      onClick={(e) => updateStock(p, 1, e)}
                    >
                      <Plus size={20} />
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          <div className="control-panel">
            <div className="filter-sort-row">
              <select
                className="custom-select"
                style={{ flex: 1.5 }}
                value={filterVendor}
                onChange={(e) => setFilterVendor(e.target.value)}
              >
                <option value="ALL">全業者を表示</option>
                {vendors.map((v) => (
                  <option key={v} value={v}>
                    {v}
                  </option>
                ))}
              </select>
              <select
                className="custom-select"
                style={{ flex: 1 }}
                value={sortOrder}
                onChange={(e) => setSortOrder(e.target.value)}
              >
                <option value="NAME">商品名順</option>
                <option value="UPDATED">更新日順</option>
                <option value="FREQ">頻度順</option>
              </select>
            </div>
            <div className="panel-row">
              <button
                className="btn-action btn-green"
                onClick={generateOrderText}
              >
                <FileDown size={18} /> 発注コピー
              </button>
              <button
                className="btn-action btn-outline"
                onClick={() => fetchCombinedHistory(null)}
              >
                <BarChart2 size={18} /> 全履歴・分析
              </button>
            </div>
            <div className="hidden md:block">
  {/* CSVインポートのコンポーネント */}
            <label
              className="btn-action btn-blue"
              style={{ background: '#5856d6', color: 'white' }}
            >
              <Upload size={18} /> CSV取込
              <input
                type="file"
                hidden
                accept=".csv"
                onChange={handleFileUpload}
              />
            </label>
</div>
          </div>
        </div>
        <input
          type="file"
          hidden
          ref={fileInputRef}
          accept="image/*"
          onChange={handleFileSelect}
        />

        {showHistory && (
          <div className="modal-overlay" onClick={() => setShowHistory(false)}>
            <div className="modal-content" onClick={(e) => e.stopPropagation()}>
              <div className="modal-header">
                <span>
                  <History size={20} style={{ verticalAlign: 'middle' }} />{' '}
                  統合履歴レポート
                </span>
                <button
                  onClick={() => setShowHistory(false)}
                  style={{
                    border: 'none',
                    background: 'none',
                    fontSize: '1.5rem',
                    cursor: 'pointer',
                  }}
                >
                  ×
                </button>
              </div>
              <div className="modal-body">
                <div className="history-sidebar">
                  <input
                    type="text"
                    placeholder="商品検索..."
                    value={itemSearch}
                    onChange={(e) => setItemSearch(e.target.value)}
                    style={{
                      padding: '8px',
                      borderRadius: '6px',
                      border: '1px solid #ddd',
                      width: '90%',
                    }}
                  />
                  <div
                    style={{ display: 'flex', gap: '5px', marginTop: '10px' }}
                  >
                    <button
                      className={`btn-action ${
                        viewMode === 'list' ? 'btn-blue' : 'btn-outline'
                      }`}
                      onClick={() => setViewMode('list')}
                      style={{ fontSize: '0.8rem', padding: '5px' }}
                    >
                      リスト
                    </button>
                    <button
                      className={`btn-action ${
                        viewMode === 'graph' ? 'btn-blue' : 'btn-outline'
                      }`}
                      onClick={() => setViewMode('graph')}
                      style={{ fontSize: '0.8rem', padding: '5px' }}
                    >
                      グラフ
                    </button>
                  </div>
                  <div
                    style={{
                      fontSize: '0.8rem',
                      fontWeight: 'bold',
                      color: '#888',
                      marginTop: '15px',
                    }}
                  >
                    業者絞り込み
                  </div>
                  {Object.keys(histFilterVendor).length === 0 && (
                    <div style={{ fontSize: '0.7rem', color: '#999' }}>
                      全業者を表示中
                    </div>
                  )}
                  {Object.keys(histFilterVendor).map((v) => (
                    <label
                      key={v}
                      style={{
                        display: 'flex',
                        gap: '5px',
                        fontSize: '0.8rem',
                        cursor: 'pointer',
                        marginBottom: '5px',
                      }}
                    >
                      <input
                        type="checkbox"
                        checked={histFilterVendor[v]}
                        onChange={() =>
                          setHistFilterVendor((prev) => ({
                            ...prev,
                            [v]: !prev[v],
                          }))
                        }
                      />{' '}
                      {v}
                    </label>
                  ))}
                </div>
                <div className="history-main">
                  {viewMode === 'graph' ? (
                    <div>
                      <h3
                        style={{
                          fontSize: '1rem',
                          marginBottom: '10px',
                          color: '#555',
                        }}
                      >
                        納品数推移: {itemSearch || '全商品'}
                      </h3>
                      <div className="chart-container">
                        <div className="chart-y-axis">
                          <span>{processedHistory.maxQty}</span>
                          <span>{Math.round(processedHistory.maxQty / 2)}</span>
                          <span>0</span>
                        </div>
                        <div className="chart-plot-area">
                          {processedHistory.graph.map((d, i) => (
                            <div key={i} className="chart-date-group">
                              <div className="chart-bars-row">
                                <div
                                  className="bar-stock"
                                  style={{
                                    height: `${
                                      (d.stock / processedHistory.maxQty) * 100
                                    }%`,
                                  }}
                                  title={`在庫: ${d.stock}`}
                                >
                                  {d.stock > 0 && (
                                    <span className="bar-label-stock">
                                      {d.stock}
                                    </span>
                                  )}
                                </div>
                                <div
                                  className="bar-delivery"
                                  style={{
                                    height: `${
                                      (d.qty / processedHistory.maxQty) * 100
                                    }%`,
                                  }}
                                  title={`納品: ${d.qty}`}
                                >
                                  {d.qty > 0 && (
                                    <span className="bar-label-top">
                                      +{d.qty}
                                    </span>
                                  )}
                                </div>
                              </div>
                              <div className="chart-x-label">
                                {d.labelDate}
                                <br />
                                <span className="day-we">{d.labelWd}</span>
                              </div>
                            </div>
                          ))}
                          {processedHistory.graph.length === 0 && (
                            <div style={{ color: '#999', margin: 'auto' }}>
                              データがありません
                            </div>
                          )}
                        </div>
                      </div>
                      <div
                        style={{
                          fontSize: '0.75rem',
                          color: '#999',
                          textAlign: 'center',
                          marginTop: '15px',
                          display: 'flex',
                          justifyContent: 'center',
                          gap: '15px',
                        }}
                      >
                        <span
                          style={{
                            display: 'flex',
                            alignItems: 'center',
                            gap: '4px',
                          }}
                        >
                          <div
                            style={{
                              width: '10px',
                              height: '10px',
                              background: '#ccc',
                            }}
                          ></div>{' '}
                          在庫
                        </span>
                        <span
                          style={{
                            display: 'flex',
                            alignItems: 'center',
                            gap: '4px',
                          }}
                        >
                          <div
                            style={{
                              width: '10px',
                              height: '10px',
                              background: '#007aff',
                            }}
                          ></div>{' '}
                          納品
                        </span>
                      </div>
                    </div>
                  ) : (
                    <div>
                      {/* ★カード化された履歴リスト */}
                      {processedHistory.list.map((rec, i) => {
                        const product = products.find(
                          (p) => p.name === rec.productName
                        );
                        const imgUrl = product ? product.imageUrl : null;
                        return (
                          <div key={i} className="history-item">
                            {/* 左: 画像サムネイル */}
                            {imgUrl ? (
                              <img
                                src={imgUrl}
                                className="history-thumb"
                                alt=""
                              />
                            ) : (
                              <div className="history-thumb-placeholder">
                                <ImageIcon size={18} color="#ccc" />
                              </div>
                            )}

                            <div
                              style={{
                                fontSize: '0.8rem',
                                color: '#999',
                                width: '80px',
                              }}
                            >
                              {rec.displayDate}
                              <br />
                              <span
                                className={`history-type-badge ${
                                  rec.type === 'IMPORT'
                                    ? 'badge-import'
                                    : 'badge-manual'
                                }`}
                              >
                                {rec.type === 'IMPORT' ? '納品' : '調整'}
                              </span>
                            </div>
                            <div style={{ flex: 1 }}>
                              <div style={{ fontWeight: 'bold' }}>
                                {rec.productName}
                              </div>
                              <div
                                style={{ fontSize: '0.8rem', color: '#666' }}
                              >
                                {rec.vendor} {rec.user && `(by ${rec.user})`}
                              </div>
                            </div>
                            <div style={{ textAlign: 'right' }}>
                              <div
                                style={{
                                  fontSize: '1.1rem',
                                  fontWeight: 'bold',
                                  color:
                                    rec.quantity > 0 ? '#007aff' : '#ff3b30',
                                }}
                              >
                                {rec.quantity > 0 ? '+' : ''}
                                {rec.quantity}
                              </div>
                              {rec.stockBefore !== undefined &&
                                rec.stockBefore !== '?' && (
                                  <div
                                    style={{
                                      fontSize: '0.7rem',
                                      color: '#999',
                                    }}
                                  >
                                    前:{rec.stockBefore}
                                  </div>
                                )}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>
        )}
        {showAnalysis && (
          <div className="modal-overlay">
            <div
              className="modal-content"
              style={{ height: 'auto', maxHeight: '80vh' }}
            >
              <div className="modal-header">CSV取込・分析</div>
              <div style={{ padding: '20px', overflowY: 'auto' }}>
                <div
                  style={{
                    marginBottom: '15px',
                    color: '#34c759',
                    fontWeight: 'bold',
                  }}
                >
                  新規登録候補: {analysisData.newItems.length}件
                </div>
                {analysisData.newItems.map((item) => (
                  <label
                    key={item.name}
                    style={{ display: 'block', marginBottom: '5px' }}
                  >
                    <input
                      type="checkbox"
                      checked={!!selectedNew[item.name]}
                      onChange={() =>
                        setSelectedNew((p) => ({
                          ...p,
                          [item.name]: !p[item.name],
                        }))
                      }
                    />{' '}
                    {item.name}
                  </label>
                ))}
                <div
                  style={{
                    marginTop: '15px',
                    marginBottom: '15px',
                    color: '#ff3b30',
                    fontWeight: 'bold',
                  }}
                >
                  削除候補: {analysisData.obsoleteItems.length}件
                </div>
                {analysisData.obsoleteItems.map((item) => (
                  <label
                    key={item.id}
                    style={{ display: 'block', marginBottom: '5px' }}
                  >
                    <input
                      type="checkbox"
                      checked={!!selectedObsolete[item.id]}
                      onChange={() =>
                        setSelectedObsolete((p) => ({
                          ...p,
                          [item.id]: !p[item.id],
                        }))
                      }
                    />{' '}
                    {item.name}
                  </label>
                ))}
                <div
                  style={{
                    marginTop: '20px',
                    display: 'flex',
                    gap: '10px',
                    justifyContent: 'end',
                  }}
                >
                  <button
                    className="btn-action"
                    onClick={() => setShowAnalysis(false)}
                  >
                    キャンセル
                  </button>
                  <button
                    className="btn-action btn-blue"
                    onClick={executeChanges}
                  >
                    反映実行
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </>
  );
};

export default InventoryApp;
