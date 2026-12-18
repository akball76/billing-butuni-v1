const fs = require('node:fs');
if (fs.existsSync('settings.json') || fs.existsSync('.env')) { console.error('Konfigurasi sudah ada. Periksa settings.json dan .env sebelum melanjutkan.'); process.exit(1); }
const key = () => require('node:crypto').randomBytes(24).toString('hex');
const name = process.argv[2] || 'BILLING BUTUNI';
const settings = {
 company_header:name, footer_info:name, company_email:'',company_phone:'',company_address:'',company_manager:'', operational_hours:'',
 timezone:'Asia/Jakarta',server_port:3000, server_host:'127.0.0.1',
 admin_username:'admin',admin_password:key().slice(0,20),session_secret:key(),admin_api_key:key(),webhook_secret:key(),
 whatsapp_enabled:false,whatsapp_admin_numbers:[],telegram_enabled:false,genieacs_monitoring_enabled:false,genieacs_url:'http://127.0.0.1:7557',mikrotik_host:'127.0.0.1',mikrotik_user:'',mikrotik_password:'',mikrotik_port:8728,
 tripay_enabled:false,midtrans_enabled:false,xendit_enabled:false,duitku_enabled:false,qris_static_enabled:false,auto_backup_enabled:false,usage_tracking_enabled:false,radius_enabled:'0',radius_secret:key(),use_builtin_acs:false,login_otp_enabled:false,isolir_day:20
};
for(const d of ['database','data','public/uploads']) fs.mkdirSync(d,{recursive:true});
fs.writeFileSync('settings.json',JSON.stringify(settings,null,2),{mode:0o600,flag:'wx'});
fs.writeFileSync('.env','MY_WEBHOOK_SECRET='+settings.webhook_secret+'\n',{mode:0o600,flag:'wx'});
console.log('Akun admin tersimpan di settings.json');
