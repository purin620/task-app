const express = require('express');
const path = require('path');

const app = express();
const PORT = process.env.PORT || 3000;

app.use(express.static(path.join(__dirname, 'docs')));

app.listen(PORT, () => {
  console.log(`Cadence 教員手帳を起動しました: http://localhost:${PORT}`);
});
