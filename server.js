const http = require('http');
const https = require('https');
const fs = require('fs');
const path = require('path');

const GROQ_API_KEY = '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';
const PORT = 3000;

const server = http.createServer((req, res) => {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');

  if (req.method === 'OPTIONS') {
    res.writeHead(204);
    res.end();
    return;
  }

  // Serve HTML file
  if (req.method === 'GET' && (req.url === '/' || req.url.includes('.html'))) {
    // Try to find the HTML file in current directory
    const files = fs.readdirSync(__dirname);
    const htmlFile = files.find(f => f.endsWith('.html'));
    
    if (!htmlFile) {
      res.writeHead(404);
      res.end('No HTML file found in: ' + __dirname);
      return;
    }

    const filePath = path.join(__dirname, htmlFile);
    console.log('Serving:', filePath);
    
    fs.readFile(filePath, (err, data) => {
      if (err) {
        res.writeHead(500);
        res.end('Error reading file: ' + err.message);
        return;
      }
      res.writeHead(200, { 'Content-Type': 'text/html' });
      res.end(data);
    });
    return;
  }

  // Proxy Groq API
  if (req.method === 'POST' && req.url === '/api/chat') {
    let body = '';
    req.on('data', chunk => body += chunk);
    req.on('end', () => {
      const options = {
        hostname: 'api.groq.com',
        path: '/openai/v1/chat/completions',
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${GROQ_API_KEY}`,
          'Content-Length': Buffer.byteLength(body)
        }
      };

      const proxyReq = https.request(options, (proxyRes) => {
        let data = '';
        proxyRes.on('data', chunk => data += chunk);
        proxyRes.on('end', () => {
          res.writeHead(proxyRes.statusCode, { 'Content-Type': 'application/json' });
          res.end(data);
        });
      });

      proxyReq.on('error', (err) => {
        console.error('Proxy error:', err);
        res.writeHead(500, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ error: err.message }));
      });

      proxyReq.write(body);
      proxyReq.end();
    });
    return;
  }

  res.writeHead(404);
  res.end('Not found');
});

server.listen(PORT, () => {
  console.log('');
  console.log('✅ Nikesh AI is running!');
  console.log('👉 Open this in your browser: http://localhost:' + PORT);
  console.log('📁 Serving files from: ' + __dirname);
  console.log('');
});