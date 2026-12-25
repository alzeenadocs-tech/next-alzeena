const fs = require('fs');
const path = require('path');
const https = require('https');

const directories = [
  'public/images/slider',
  'public/images/categories',
  'public/images/products',
  'public/images/offers',
];

// Create directories
directories.forEach(dir => {
  const fullPath = path.join(process.cwd(), dir);
  if (!fs.existsSync(fullPath)) {
    fs.mkdirSync(fullPath, { recursive: true });
  }
});

// Download placeholder images
const downloadImage = (url, filepath) => {
  return new Promise((resolve, reject) => {
    https.get(url, (response) => {
      if (response.statusCode === 200) {
        const writeStream = fs.createWriteStream(filepath);
        response.pipe(writeStream);
        writeStream.on('finish', () => {
          writeStream.close();
          resolve();
        });
      } else {
        reject(new Error(`Failed to download ${url}`));
      }
    }).on('error', reject);
  });
};

// Download images for each section
const downloadImages = async () => {
  // Slider images
  for (let i = 1; i <= 3; i++) {
    await downloadImage(
      `https://picsum.photos/1920/500?random=${i}`,
      path.join(process.cwd(), `public/images/slider/slide${i}.jpg`)
    );
  }

  // Category images
  const categories = ['tshirts', 'shirts', 'pants', 'accessories'];
  for (const category of categories) {
    await downloadImage(
      `https://picsum.photos/400/400?random=${category}`,
      path.join(process.cwd(), `public/images/categories/${category}.jpg`)
    );
  }

  // Product images
  const products = [
    'unity-tshirt-1',
    'unity-tshirt-2',
    'unity-tshirt-3',
    'oxford-shirt-1',
    'oxford-shirt-2',
    'chinos-1',
    'chinos-2',
  ];
  for (const product of products) {
    await downloadImage(
      `https://picsum.photos/800/800?random=${product}`,
      path.join(process.cwd(), `public/images/products/${product}.jpg`)
    );
  }

  // Offer images
  for (let i = 1; i <= 2; i++) {
    await downloadImage(
      `https://picsum.photos/800/400?random=offer${i}`,
      path.join(process.cwd(), `public/images/offers/offer${i}.jpg`)
    );
  }
};

downloadImages().catch(console.error); 