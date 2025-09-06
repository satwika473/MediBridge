// One-off maintenance script to remove legacy 'articleId_1' index
// and ensure proper unique index on chatId
// Usage: node scripts/fixChatIndexes.js

require('dotenv').config();
const mongoose = require('mongoose');
const path = require('path');

async function run() {
  const mongoUrl = process.env.mongo_url;
  if (!mongoUrl) {
    console.error('mongo_url env var missing');
    process.exit(1);
  }
  await mongoose.connect(mongoUrl);
  console.log('Connected to MongoDB');

  const Chat = require(path.join('..','models','chat'));

  const indexes = await Chat.collection.indexes();
  console.log('Existing indexes:', indexes.map(i => i.name));

  // Drop legacy articleId index if present
  if (indexes.find(i => i.name === 'articleId_1')) {
    try {
      await Chat.collection.dropIndex('articleId_1');
      console.log('Dropped legacy index articleId_1');
    } catch (e) {
      console.warn('Failed to drop articleId_1 (maybe already removed):', e.message);
    }
  } else {
    console.log('Legacy index articleId_1 not found.');
  }

  // Ensure chatId unique index exists
  if (!indexes.find(i => i.name === 'chatId_1')) {
    try {
      await Chat.collection.createIndex({ chatId: 1 }, { unique: true });
      console.log('Created unique index chatId_1');
    } catch (e) {
      console.warn('Could not create chatId_1 index:', e.message);
    }
  } else {
    console.log('chatId_1 index already exists.');
  }

  await mongoose.disconnect();
  console.log('Done.');
}

run().catch(err => { console.error(err); process.exit(1); });
