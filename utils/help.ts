const guides = {
  "Getting started": [
    ["Create an account","Use your invitation and choose Create account.","Enter your name, email and a new password. Confirm it and submit."],
    ["Sign in","Choose Sign in. Enter your email and current password.","Use Forgot password if you need recovery instructions."],
    ["Read the dashboard","Open Home. Check balances by currency.","Review recent activity or search for a transaction."],
    ["Create your first wallet","Open Wallets and choose New wallet.","Name it and check its currency and opening amount before saving."],
  ],
  Transactions: [
    ["Add an expense","Choose Add expense. Enter the amount.","Check the wallet, category and date. Choose Save expense."],
    ["Add income","Choose Add income. Enter the amount.","Confirm the wallet and date. Choose Save income."],
    ["Edit a transaction","Open an eligible entry in history.","Change the details. Choose Save changes and wait for confirmation."],
    ["Delete a transaction","Open the transaction and choose Delete transaction.","Check the wallet impact before confirming. Deletion cannot be undone."],
    ["Select wallets and categories","Tap Wallet and check the currency.","For expenses, choose a category. Changing the transaction type clears the category."],
  ],
  "Wallets and statistics": [
    ["Manage wallets","Open Wallets and select a wallet.","Use Edit wallet for available changes. Wallet deletion is unavailable."],
    ["Understand balances","Select one wallet and check its currency.","Compare the opening balance plus income minus expenses with the current balance."],
    ["Spending categories","Open Statistics and pick a reporting period.","Select a donut segment to inspect spending for that category."],
    ["Read graphical statistics","Choose a currency and period in Statistics.","Compare income and expense bars with the net cash flow line. Reporting dates use UTC."],
    ["Historical wallet restrictions","Check Wallets for unconfirmed currency.","Keep restricted records unchanged until reviewed. Never guess the currency."],
  ],
  "Account and security": [
    ["Reset a password","From Sign in choose Forgot password and request instructions.","If you receive a valid link, follow it and sign in again."],
    ["Change a password","Open More and your profile. Choose Change password.","Verify your current password, confirm the new one and choose Update password."],
    ["Google sign-in","Google sign-in is unavailable in this build.","Use the existing sign-in method for your account."],
    ["Enable biometrics","Enroll a strong biometric in Android settings.","In Settings under Security, enable biometrics and complete the system prompt."],
    ["Automatic locking","With biometrics on, choose when to lock after backgrounding.","Anyone can reopen the app during a delay. Password fallback requires internet. Local PIN is unavailable. A restart requires verification."],
  ],
  "Privacy and data": [
    ["Hide financial amounts","Open Settings and turn on Hide financial amounts.","Check Home. Forms and exported files can still show amounts."],
    ["Export transactions","Choose Export transactions in More.","Review the export and choose a private local folder. Protect the resulting file."],
    ["Screen capture","Open Settings and expand Security details for capture status.","Keep private data out of view. Protection depends on the platform and cannot stop external cameras."],
    ["Account deletion","Account deletion is unavailable in this build.","Sign out from Profile to leave the account. Signing out keeps your records."],
  ],
};
export function searchHelp(query:string) {
  const term=query.trim().toLowerCase();
  return Object.entries(guides).map(([group,articles])=>({
    group,articles:articles.filter(row=>[group,...row].join(" ").toLowerCase().includes(term)),
  })).filter(result=>result.articles.length);
}
