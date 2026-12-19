// Payment events can originate from the portal, a cashier, or a payment gateway.
module.exports = function initFup(db) {
  if (!db.pragma('table_info(packages)').some(c=>c.name==='fup_reset_day')) {
    db.exec('ALTER TABLE packages ADD COLUMN fup_reset_day INTEGER NOT NULL DEFAULT 1 CHECK(fup_reset_day BETWEEN 0 AND 31)');
  }
  db.exec(`
    CREATE TABLE IF NOT EXISTS fup_usage (
      customer_id INTEGER PRIMARY KEY REFERENCES customers(id) ON DELETE CASCADE,
      cycle TEXT NOT NULL, used INTEGER NOT NULL DEFAULT 0,
      last_rx INTEGER, last_tx INTEGER, session TEXT, measured INTEGER,
      applied TEXT, note TEXT DEFAULT 'Menunggu pemeriksaan profil'
    );
    CREATE TRIGGER IF NOT EXISTS fup_change AFTER UPDATE OF package_id,pppoe_username,router_id ON customers
    WHEN OLD.package_id IS NOT NEW.package_id OR OLD.pppoe_username IS NOT NEW.pppoe_username OR OLD.router_id IS NOT NEW.router_id
    BEGIN
      UPDATE fup_usage SET used=0,session=NULL,last_rx=NULL,last_tx=NULL,measured=NULL WHERE customer_id=NEW.id;
    END;
    CREATE TRIGGER IF NOT EXISTS fup_switch AFTER UPDATE OF use_fup ON packages
    WHEN NEW.use_fup IS NOT OLD.use_fup
    BEGIN
      UPDATE fup_usage SET used=0,session=NULL,last_rx=NULL,last_tx=NULL,measured=NULL
      WHERE customer_id IN (SELECT id FROM customers WHERE package_id=NEW.id);
    END;
  `);
  for (const [key,event,condition] of [['insert','INSERT',''],['update','UPDATE OF status',"AND OLD.status IS NOT 'paid'"]]) {
    db.exec(`CREATE TRIGGER IF NOT EXISTS fup_paid_${key} AFTER ${event} ON invoices
      WHEN NEW.status='paid' ${condition}
      BEGIN
        UPDATE fup_usage SET used=0,session=NULL,last_rx=NULL,last_tx=NULL,measured=NULL
        WHERE customer_id=NEW.customer_id AND EXISTS (
          SELECT 1 FROM customers c JOIN packages p ON c.package_id=p.id
          WHERE c.id=NEW.customer_id AND p.use_fup=1 AND p.fup_reset_day=0
        );
      END;`);
  }
};
