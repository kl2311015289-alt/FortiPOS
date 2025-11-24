const bcrypt = require('bcrypt');
bcrypt.hash('123456', 10).then(hash => console.log(hash));


const hash = '$2b$10$fPzWMWQdQm9FmyncOGr7SuQ4RsCITUagYDPRCB2hHfnAKteg9RWWq';
const plainPassword = '123456'; // 👈 replace this if you used a different password when inserting

bcrypt.compare(plainPassword, hash, (err, isMatch) => {
  if (err) throw err;
  console.log(isMatch ? '✅ Match! Password is correct.' : '❌ No match. Password is wrong.');
});
