// Public Credly data. The credentials section reads this file; nothing else needs to change.
//
// profileUrl: your PUBLIC profile, e.g. 'https://www.credly.com/users/your-name'
//             (not the private .../earner/dashboard/home page).
// badges:     one entry per public badge page. Example:
//   {
//     title: 'Badge title', issuer: 'Issuer', issued: 'March 2026', expires: '',
//     url: 'https://www.credly.com/badges/xxxxxxxx-xxxx-xxxx-xxxx-xxxxxxxxxxxx/public_url',
//     image: 'assets/badges/badge.png', skills: ['Skill'],
//   }
// While both are empty, the page shows the CV credentials only and claims no verification.
window.CREDLY = { profileUrl: '', badges: [] };
