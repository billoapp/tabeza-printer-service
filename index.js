#!/usr/bin/env node
/**
 * Tabeza Printer Service
 * 
 * Runs locally on venue computer to intercept POS print jobs
 * This is a Node.js alternative to native drivers for faster MVP
 */

const express = require('express');
const cors = require('cors');
const { exec } = require('child_process');
const fs = require('fs');
const path = require('path');

const app = express();
const PORT = 8765;

// Configuration
let config = {
  barId: process.env.TABEZA_BAR_ID || '',
  apiUrl: process.env.TABEZA_API_URL || 'https://your-app.vercel.app',
  driverId: generateDriverId(),
};

// Middleware
app.use(cors());
app.use(express.json());
app.use(express.raw({ type: 'application/octet-stream', limit: '10mb' }));

// Health check endpoint
app.get('/api/status', (req, res) => {
  res.json({
    status: 'running',
    version: '1.0.0',
    printerName: 'Tabeza Receipt Printer',
    timestamp: new Date().toISOString(),
    barId: config.barId,
    driverId: config.driverId,
  });
});

// Test print endpoint
app.post('/api/test-print', async (req, res) => {
  const { barId, testMessage } = req.body;
  
  console.log(`📄 Test print requested for bar: ${barId}`);
  
  try {
    // Send test receipt to cloud
    const testReceipt = createTestReceipt(testMessage);
    await sendToCloud(testReceipt);
    
    res.json({
      success: true,
      jobId: `test-${Date.now()}`,
      message: 'Test print sent successfully',
    });
  } catch (error) {
    console.error('Test print failed:', error);
    res.status(500).json({
      success: false,
      error: error.message,
    });
  }
});

// Configure endpoint
app.post('/api/configure', (req, res) => {
  const { barId, apiUrl } = req.body;
  
  if (barId) config.barId = barId;
  if (apiUrl) config.apiUrl = apiUrl;
  
  // Save config to file
  saveConfig(config);
  
  res.json({
    success: true,
    config: {
      barId: config.barId,
      apiUrl: config.apiUrl,
      driverId: config.driverId,
    },
  });
});

// Receive print job from POS (via print spooler hook)
app.post('/api/print-job', async (req, res) => {
  try {
    const printData = req.body;
    
    console.log(`🖨️ Print job received (${printData.length} bytes)`);
    
    // Parse and send to cloud
    const jobId = await processPrintJob(printData);
    
    res.json({
      success: true,
      jobId,
    });
  } catch (error) {
    console.error('Print job processing failed:', error);
    res.status(500).json({
      success: false,
      error: error.message,
    });
  }
});

// Process print job and send to cloud
async function processPrintJob(printData) {
  const jobId = `job-${Date.now()}`;
  
  // Convert to base64
  const base64Data = Buffer.from(printData).toString('base64');
  
  // Send to cloud API
  await sendToCloud({
    driverId: config.driverId,
    barId: config.barId,
    timestamp: new Date().toISOString(),
    rawData: base64Data,
    printerName: 'Tabeza Receipt Printer',
    metadata: {
      jobId,
      source: 'node-service',
    },
  });
  
  return jobId;
}

// Send data to Tabeza cloud
async function sendToCloud(payload) {
  const url = `${config.apiUrl}/api/printer/relay`;
  
  const response = await fetch(url, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(payload),
  });
  
  if (!response.ok) {
    throw new Error(`Cloud API error: ${response.status}`);
  }
  
  return await response.json();
}

// Generate unique driver ID
function generateDriverId() {
  const { hostname } = require('os');
  return `driver-${hostname()}-${Date.now()}`;
}

// Create test receipt
function createTestReceipt(message) {
  const testData = `
TABEZA TEST RECEIPT
${message || 'Test Print'}
Time: ${new Date().toLocaleString()}

1x Test Item         10.00

Total:               10.00

Thank you!
  `.trim();
  
  return {
    driverId: config.driverId,
    barId: config.barId,
    timestamp: new Date().toISOString(),
    rawData: Buffer.from(testData).toString('base64'),
    printerName: 'Tabeza Receipt Printer',
    documentName: 'Test Receipt',
    metadata: {
      jobId: `test-${Date.now()}`,
      source: 'test',
    },
  };
}

// Save config to file
function saveConfig(cfg) {
  const configPath = path.join(__dirname, 'config.json');
  fs.writeFileSync(configPath, JSON.stringify(cfg, null, 2));
}

// Load config from file
function loadConfig() {
  const configPath = path.join(__dirname, 'config.json');
  if (fs.existsSync(configPath)) {
    const data = fs.readFileSync(configPath, 'utf8');
    return JSON.parse(data);
  }
  return null;
}

// Start server
function start() {
  // Load saved config
  const savedConfig = loadConfig();
  if (savedConfig) {
    config = { ...config, ...savedConfig };
  }
  
  app.listen(PORT, () => {
    console.log(`
╔════════════════════════════════════════╗
║   Tabeza Printer Service Running      ║
╠════════════════════════════════════════╣
║  Port:     ${PORT}                        ║
║  Bar ID:   ${config.barId || 'Not configured'}           ║
║  Driver:   ${config.driverId.substring(0, 20)}...  ║
╚════════════════════════════════════════╝

Service is ready to receive print jobs.
Configure your POS to print to: http://localhost:${PORT}
    `);
  });
}

// Handle shutdown
process.on('SIGINT', () => {
  console.log('\n👋 Shutting down Tabeza Printer Service...');
  process.exit(0);
});

// Start the service
start();
