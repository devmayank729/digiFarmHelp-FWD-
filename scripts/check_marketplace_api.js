const http = require('http');
const url = 'http://localhost:3500/api/marketplace/products';

http.get(url, (res) => {
  let data = '';
  res.on('data', chunk => data += chunk);
  res.on('end', () => {
    console.log('STATUS', res.statusCode);
    if (res.statusCode === 200) {
      try {
        const json = JSON.parse(data);
        console.log('SUCCESS: Found', json.products ? json.products.length : 'unknown', 'products');
      } catch (e) {
        console.log('BODY RAW (first 200 chars):', data.slice(0, 200));
      }
    } else {
      console.log('BODY RAW (first 200 chars):', data.slice(0, 200));
    }
    process.exit(0);
  });
}).on('error', (err) => {
  console.error('REQUEST ERROR', err.message);
  process.exit(2);
});