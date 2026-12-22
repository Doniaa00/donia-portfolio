// Public Credly data. The credentials section reads this file; nothing else needs to change.
// Source: https://www.credly.com/users/donia-mabrouk (read 22 December 2026).
//
// Only badges for credentials listed in the CV belong here.
//   replaces: id of the plain CV card that this badge stands in for ('aws', 'vision', 'google'), if any.
//   url:      the public badge page. Dashboard addresses are ignored.
const badge = (id) => `https://www.credly.com/badges/${id}/public_url`;
const image = (path) => `https://images.credly.com/images/${path}`;
window.CREDLY = {
  profileUrl: 'https://www.credly.com/users/donia-mabrouk',
  badges: [
    { replaces: 'aws', title: 'AWS Academy Graduate - Machine Learning Foundations - Training Badge', issuer: 'Amazon Web Services Training and Certification', issued: '23 April 2026', url: badge('b6bfdd1b-edf4-4b44-aa42-ba2a06a35b25'), image: image('727c2754-d727-4e27-a1aa-3de2425ce239/blob') },
    { replaces: 'vision', title: 'Computer Vision and Image Processing Essentials', issuer: 'Coursera, authorized by IBM', issued: '16 April 2025', url: badge('91d9df73-ffcb-45e3-951e-c8f889ade802'), image: image('030dff43-c0f1-4328-83d3-31e3124ca068/image.png') },
    { replaces: 'google', title: 'Google IT Support Professional Certificate (v2)', issuer: 'Coursera', issued: '18 August 2025', url: badge('f4bbb185-bcfa-444a-a1c9-2510530ea9ff'), image: image('fb97a12f-c0f1-4f37-9b7d-4a830199fe84/GCC_badge_IT_Support_1000x1000.png') },
    { title: 'Advanced Deep Learning Specialist', issuer: 'Coursera, authorized by IBM', issued: '7 November 2026', url: badge('20f93711-d173-4263-a3e4-541bfff55f6c'), image: image('3e91c6f6-1d05-4b40-9005-4344e35edaff/Coursera_20Advanced_20Deep_20Learning_20Specialist.png') },
    { title: 'Deep Learning with PyTorch', issuer: 'Coursera, authorized by IBM', issued: '7 November 2026', url: badge('287488f7-b279-4fac-ab42-95c4032cf3b3'), image: image('b480dfb3-5387-491d-a8db-0e01ad620b51/Coursera_20Deep_20Learning_20with_20PyTorch.png') },
    { title: 'Deep Learning Essentials with Keras', issuer: 'Coursera, authorized by IBM', issued: '8 July 2026', url: badge('05cadcda-1804-4969-a586-8cf134a7f981'), image: image('91de936a-1322-446d-9ea6-949d78c57428/image.png') },
    { title: 'Machine Learning with Python (V2)', issuer: 'Coursera, authorized by IBM', issued: '17 March 2026', url: badge('de88d78a-9e3c-4107-b81e-317d8ef11f12'), image: image('56c60565-e945-4bcd-b8a6-9b2f43e1b0d9/Coursera_20Machine_20Learning_20with_20Python_20V2.png') },
  ],
};
