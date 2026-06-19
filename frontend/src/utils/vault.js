const SALT = "AAP_V4_SECURE";
// Check env for actual secret
const makeKey = (campus, roll) => `${campus.toUpperCase()}_${roll.toUpperCase()}`;

export const getAccounts = () => {
  try {
    const raw = localStorage.getItem('aap_accounts');
    if (!raw) return [];
    
    let accounts = JSON.parse(raw);
    if (!Array.isArray(accounts)) throw new Error("Vault is not an array");

    accounts = accounts.map(a => {
        if (!a.campus) return { ...a, campus: 'AUS' };
        return a;
    });

    accounts = accounts.filter(a => a && typeof a === 'object' && typeof a.roll === 'string' && typeof a.pass === 'string' && typeof a.name === 'string');

    let foundDefault = false;
    accounts = accounts.map(a => {
        let isDef = Boolean(a.isDefault);
        if (isDef) {
            if (foundDefault) isDef = false; 
            else foundDefault = true;
        }
        return { ...a, isDefault: isDef };
    });

    const validAccounts = [];
    for (const a of accounts) {
        try {
            const decrypted = atob(a.pass).replace(SALT, '');
            if (decrypted) validAccounts.push({ ...a, pass: decrypted });
        } catch(e) {}
    }

    localStorage.setItem('aap_accounts', JSON.stringify(validAccounts.map(a => ({...a, pass: btoa(a.pass + SALT)}))));
    return validAccounts;
  } catch (error) {
    localStorage.removeItem('aap_accounts');
    return [];
  }
};

export const saveAccount = (campus, roll, pass, name) => {
  try {
    const accounts = getAccounts();
    const encryptedPass = btoa(pass + SALT); 
    const exists = accounts.some(a => a.campus === campus && a.roll === roll);
    if (exists) return;
    const newAcc = { campus, roll, pass: encryptedPass, name, isDefault: accounts.length === 0 };
    const encryptedAccounts = accounts.map(a => ({...a, pass: btoa(a.pass + SALT)}));
    localStorage.setItem('aap_accounts', JSON.stringify([...encryptedAccounts, newAcc]));
  } catch(e) {}
};

export const removeAccount = (campus, roll) => {
  try {
    const accounts = getAccounts();
    const remaining = accounts.filter(a => !(a.campus === campus && a.roll === roll)).map(a => ({...a, pass: btoa(a.pass + SALT)}));
    localStorage.setItem('aap_accounts', JSON.stringify(remaining));

    const rawHistory = localStorage.getItem('aap_history');
    if (rawHistory) {
        const history = JSON.parse(rawHistory);
        const compKey = makeKey(campus, roll);
        if (history[compKey]) {
            delete history[compKey];
            localStorage.setItem('aap_history', JSON.stringify(history));
        }
    }
  } catch(e) {}
};

export const setDefaultAccount = (campus, roll) => {
  try {
    const accounts = getAccounts();
    const isCurrentlyDefault = accounts.find(a => a.campus === campus && a.roll === roll)?.isDefault;
    const updated = accounts.map(a => ({ 
        ...a, 
        pass: btoa(a.pass + SALT),
        isDefault: isCurrentlyDefault ? false : (a.campus === campus && a.roll === roll)
    }));
    localStorage.setItem('aap_accounts', JSON.stringify(updated));
  } catch(e) {}
};

export const cleanOldHistory = () => {
    try {
        const raw = localStorage.getItem('aap_history');
        if (!raw) return;
        const history = JSON.parse(raw);
        const now = new Date().getTime();
        const twoDaysMs = 2 * 24 * 60 * 60 * 1000;
        
        const cleaned = {};
        for (const [key, data] of Object.entries(history)) {
            if (now - data.timestamp < twoDaysMs) cleaned[key] = data;
        }
        localStorage.setItem('aap_history', JSON.stringify(cleaned));
    } catch(e) { localStorage.removeItem('aap_history'); }
};

export const getHistoryTrend = (campus, roll) => {
    try {
        cleanOldHistory(); 
        const raw = localStorage.getItem('aap_history');
        if (!raw) return null;
        
        const history = JSON.parse(raw);
        const compKey = makeKey(campus, roll);
        const pastData = history[compKey];
        
        if (!pastData) return null;

        const diff = (parseFloat(pastData.currentPercentage) - parseFloat(pastData.previousPercentage)).toFixed(2);
        if (parseFloat(diff) === 0) return null; 

        const dateObj = new Date(pastData.timestamp);
        const dateStr = dateObj.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
        const timeStr = dateObj.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' });

        return { diff: parseFloat(diff), text: diff > 0 ? `+${diff}%` : `${diff}%`, lastSeen: `${dateStr}, ${timeStr}` };
    } catch (e) { return null; }
};

export const saveHistory = (campus, roll, newPer) => {
    try {
        cleanOldHistory();
        const raw = localStorage.getItem('aap_history');
        const history = raw ? JSON.parse(raw) : {};
        const compKey = makeKey(campus, roll);
        const pastData = history[compKey];

        if (!pastData) {
            history[compKey] = { previousPercentage: parseFloat(newPer), currentPercentage: parseFloat(newPer), timestamp: new Date().getTime() };
        } else if (parseFloat(pastData.currentPercentage) !== parseFloat(newPer)) {
            history[compKey] = { previousPercentage: parseFloat(pastData.currentPercentage), currentPercentage: parseFloat(newPer), timestamp: new Date().getTime() };
        }
        localStorage.setItem('aap_history', JSON.stringify(history));
    } catch(e) {}
};