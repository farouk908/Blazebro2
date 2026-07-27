const fs = require('fs');
let code = fs.readFileSync('src/App.tsx', 'utf-8');

// Types
code = code.replace(/interface SupabaseStatus \{[\s\S]*?\}\n/, '');

// States
code = code.replace(/  const \[supabaseStatus, setSupabaseStatus\] = useState<SupabaseStatus \| null>\(null\);\n/, '');
code = code.replace(/  const \[isSyncingSupabase, setIsSyncingSupabase\] = useState\(false\);\n/, '');
code = code.replace(/  const \[supabaseSyncMessage, setSupabaseSyncMessage\] = useState<string \| null>\(null\);\n/, '');

// function fetchSupabaseStatus
const fetchStatusRegex = /  const fetchSupabaseStatus = async \(\) => \{[\s\S]*?  \};\n/m;
code = code.replace(fetchStatusRegex, '');

// in useEffect
code = code.replace(/    fetchSupabaseStatus\(\);\n/, '');

// UI Panel
const uiPanelRegex = /            \{\/\* Supabase Integration Panel \*\/\}[\s\S]*?\{\/\* Product Registry Operations \*\/\}/m;
code = code.replace(uiPanelRegex, '{/* Product Registry Operations */}');

fs.writeFileSync('src/App.tsx', code);
