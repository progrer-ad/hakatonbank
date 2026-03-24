const { Asset, sequelize } = require('../src/models');
const { generateAssetQR } = require('../src/utils/qr');
const path = require('path');
const fs = require('fs');

async function repairQRs() {
  try {
    await sequelize.authenticate();
    console.log('Database connected.');

    const assets = await Asset.findAll();
    console.log(`Checking ${assets.length} assets...`);

    for (const asset of assets) {
      let needsUpdate = false;
      
      // If no QR URL, generate one
      if (!asset.qr_code_url) {
        console.log(`Generating QR for: ${asset.name} (${asset.id})`);
        const qrPath = await generateAssetQR(asset.id);
        asset.qr_code_url = qrPath;
        needsUpdate = true;
      } else {
        // If has URL, check if file exists
        const physicalPath = path.join(process.cwd(), asset.qr_code_url.replace(/^\//, ''));
        if (!fs.existsSync(physicalPath)) {
          console.log(`File missing, regenerating for: ${asset.name}`);
          const qrPath = await generateAssetQR(asset.id);
          asset.qr_code_url = qrPath;
          needsUpdate = true;
        } else if (!asset.qr_code_url.startsWith('/public/')) {
          // Fix path if it doesn't have /public prefix
          console.log(`Fixing path for: ${asset.name}`);
          const newPath = asset.qr_code_url.startsWith('/') ? `/public${asset.qr_code_url}` : `/public/${asset.qr_code_url}`;
          asset.qr_code_url = newPath;
          needsUpdate = true;
        }
      }

      if (needsUpdate) {
        await asset.save();
        console.log(`Updated asset: ${asset.name}`);
      }
    }

    console.log('Maintenance completed.');
    process.exit(0);
  } catch (error) {
    console.error('Maintenance failed:', error);
    process.exit(1);
  }
}

repairQRs();
