const jwt = require('jsonwebtoken');

const token = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpZCI6OCwidXNlcm5hbWUiOiJzaXRpX21hbmFnZXIiLCJyb2xlIjoibWFuYWdlciIsImlhdCI6MTc2MDAxODY1MSwiZXhwIjoxNzYwMDIyMjUxfQ.Rh34V8LUQs97VsYz92SIrJ8NHfIUMYtVA1j1K14VqPk';
const secret = process.env.JWT_SECRET || 'fallback_dev_secret'; // or paste the exact secret here to be sure

try {
  const decoded = jwt.verify(token, secret);
  console.log('✅ Valid token. Payload:', decoded);
} catch (e) {
  console.error('❌ Verify error:', e.message);
}
