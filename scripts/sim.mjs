// npm run sim: the eight-year era's report (BALANCE.md). npm run sim -- --old: the 20-year prototype's (BALANCE-20-YEARS.md).
await import(process.argv.includes('--old') ? './sim20.mjs' : './sim8.mjs');
