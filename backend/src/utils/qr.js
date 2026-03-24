const QRCode = require('qrcode');
const path = require('path');
const fs = require('fs');

const generateAssetQR = async (assetId) => {
  try {
    const qrDir = path.join(__dirname, '../../public/qr');
    if (!fs.existsSync(qrDir)) {
      fs.mkdirSync(qrDir, { recursive: true });
    }

    const qrPath = path.join(qrDir, `${assetId}.png`);
    const publicPath = `/public/qr/${assetId}.png`;
    
    // The QR code contains a URL to the public asset view page
    const frontendUrl = process.env.FRONTEND_URL || 'http://localhost:3000';
    const qrData = `${frontendUrl}/public/assets/${assetId}`;

    await QRCode.toFile(qrPath, qrData, {
      color: {
        dark: '#000000',
        light: '#ffffff'
      },
      width: 300
    });

    return publicPath;
  } catch (error) {
    console.error('QR Generation Error:', error);
    throw error;
  }
};

module.exports = { generateAssetQR };
