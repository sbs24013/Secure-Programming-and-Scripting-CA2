const { app } = require("./server");

const PORT = process.env.PORT || 3000;

app.listen(PORT, "127.0.0.1", () => {
  console.log(`Meridian Expenses (vulnerable) on http://127.0.0.1:${PORT}`);
});
