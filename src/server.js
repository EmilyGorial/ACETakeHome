require("dotenv").config(); //loading variables from .env into process.env
const express = require("express"); //importing express web framework
const { sql, getPool } = require("./db"); 
const { requireApiKey } = require("./middleware/auth"); 

const app = express();
app.use(express.json()); //allowing API to read JSON request bodies

// Helpers
function isGuid(str) {
  return typeof str === "string" &&
    /^[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[1-5][0-9a-fA-F]{3}-[89abAB][0-9a-fA-F]{3}-[0-9a-fA-F]{12}$/.test(str);
}

// public health check
//just verifying that API is running and reachable

app.get("/api/public/hello", (req, res) => {
  res.json({ message: "hello" });
});


// list all customers 
app.get("/api/customer/viewall", requireApiKey, async (req, res) => {
  try {
    //reusable SQL connection pool to database
    const pool = await getPool();
    //querying the database
    const result = await pool.request().query(`
      SELECT
        customerId,
        customerName,
        customerAddress1,
        customerAddress2,
        customerCity,
        customerState,
        customerPostalCode,
        customerTelephone,
        customerContactName,
        customerEmailAddress
      FROM dbo.Customers
      ORDER BY customerName
    `);
    //sends query back to client in JSON
    res.json(result.recordset);
  } catch (err) {
    console.error("CUSTOMERS ERROR:", err);
    res.status(500).json({ message: "Internal Server Error" });
  }
});

// list all products

app.get("/api/product/viewall", requireApiKey, async (req, res) => {
  try {
    const pool = await getPool();
    const result = await pool.request().query(`
      SELECT
        productId,
        productName,
        productCost
      FROM dbo.Products
      ORDER BY productName
    `);

    // ensure decimals come back as numbers
    const rows = result.recordset.map(r => ({
      ...r,
      productCost: Number(r.productCost),
    }));

    res.json(rows);
  } catch (err) {
    console.error("PRODUCTS ERROR:", err);
    res.status(500).json({ message: "Internal Server Error" });
  }
});


// list all orders (summary)
app.get("/api/order/viewall", requireApiKey, async (req, res) => {
  try {
    const pool = await getPool();
    const result = await pool.request().query(`
      SELECT
        invoiceNumber,
        invoiceDate,
        customerId
      FROM dbo.Orders
      ORDER BY invoiceNumber
    `);

    res.json(result.recordset);
  } catch (err) {
    console.error("ORDER VIEWALL ERROR:", err);
    res.status(500).json({ message: "Internal Server Error" });
  }
});

// list all orders that have line item details
app.get("/api/order/vieworderdetail", requireApiKey, async (req, res) => {
  try {
    const pool = await getPool();
    //this SQL query pulls orders taht are joined with customers, line items, and products
    const result = await pool.request().query(`
      SELECT
        o.invoiceNumber,
        o.invoiceDate,
        o.customerId,

        c.customerName,
        c.customerAddress1,
        c.customerAddress2,
        c.customerCity,
        c.customerState,
        c.customerPostalCode,
        c.customerTelephone,
        c.customerContactName,
        c.customerEmailAddress,

        li.lineItemId,
        li.productId,
        li.quantity,

        p.productName,
        p.productCost
      FROM dbo.Orders o
      JOIN dbo.Customers c ON c.customerId = o.customerId
      LEFT JOIN dbo.LineItems li ON li.invoiceNumber = o.invoiceNumber
      LEFT JOIN dbo.Products p ON p.productId = li.productId
      ORDER BY o.invoiceNumber DESC, li.lineItemId ASC
    `);

    // group multiple rows with same invoice order into a single order by invoiceNumber
    const byInvoice = new Map();

    for (const row of result.recordset) {
      if (!byInvoice.has(row.invoiceNumber)) {
        byInvoice.set(row.invoiceNumber, {
          customerDetail: {
            customerId: row.customerId,
            customerName: row.customerName,
            customerAddress1: row.customerAddress1,
            customerAddress2: row.customerAddress2,
            customerCity: row.customerCity,
            customerState: row.customerState,
            customerPostalCode: row.customerPostalCode,
            customerTelephone: row.customerTelephone,
            customerContactName: row.customerContactName,
            customerEmailAddress: row.customerEmailAddress,
          },
          orderDetail: {
            invoiceNumber: row.invoiceNumber,
            invoiceDate: row.invoiceDate,
            customerId: row.customerId,
          },
          lineItems: [],
        });
      }

      if (row.lineItemId) {
        const productCost = Number(row.productCost);
        const totalCost = productCost * row.quantity;

        byInvoice.get(row.invoiceNumber).lineItems.push({
          lineItemId: row.lineItemId,
          productId: row.productId,
          quantity: row.quantity,
          invoiceDate: row.invoiceDate,
          productName: row.productName,
          productCost,
          totalCost,
        });
      }
    }

    res.json(Array.from(byInvoice.values()));
  } catch (err) {
    console.error("ORDER VIEWORDERDETAIL ERROR:", err);
    res.status(500).json({ message: "Internal Server Error" });
  }
});

// get a specific order with full details
app.get("/api/order/details/:invoiceNumber", requireApiKey, async (req, res) => {
  const invoiceNumber = Number(req.params.invoiceNumber);
  if (!Number.isInteger(invoiceNumber) || invoiceNumber <= 0) {
    return res.status(400).json({ message: "Invalid input data" });
  }

  try {
    const pool = await getPool();
    //paramaterized SQL query. gets customer info for the order, gets product info per line item
    //and then filters to one specific invoice
    const result = await pool
      .request()
      .input("invoiceNumber", sql.Int, invoiceNumber)
      .query(`
        SELECT
          o.invoiceNumber,
          o.invoiceDate,
          o.customerId,

          c.customerName,
          c.customerAddress1,
          c.customerAddress2,
          c.customerCity,
          c.customerState,
          c.customerPostalCode,
          c.customerTelephone,
          c.customerContactName,
          c.customerEmailAddress,

          li.lineItemId,
          li.productId,
          li.quantity,

          p.productName,
          p.productCost
        FROM dbo.Orders o
        JOIN dbo.Customers c ON c.customerId = o.customerId
        LEFT JOIN dbo.LineItems li ON li.invoiceNumber = o.invoiceNumber
        LEFT JOIN dbo.Products p ON p.productId = li.productId
        WHERE o.invoiceNumber = @invoiceNumber
        ORDER BY li.lineItemId ASC
      `);

    if (result.recordset.length === 0) {
      return res.status(404).json({ message: "Not Found" });
    }

    const first = result.recordset[0];
    
    //using first row to build customerDetail and orderDetail
    const response = {
      customerDetail: {
        customerId: first.customerId,
        customerName: first.customerName,
        customerAddress1: first.customerAddress1,
        customerAddress2: first.customerAddress2,
        customerCity: first.customerCity,
        customerState: first.customerState,
        customerPostalCode: first.customerPostalCode,
        customerTelephone: first.customerTelephone,
        customerContactName: first.customerContactName,
        customerEmailAddress: first.customerEmailAddress,
      },
      orderDetail: {
        invoiceNumber: first.invoiceNumber,
        invoiceDate: first.invoiceDate,
        customerId: first.customerId,
      },
      lineItems: [],
    };

    //loop remaining rows to get lineItems
    for (const row of result.recordset) {
      if (row.lineItemId) {
        const productCost = Number(row.productCost);
        const totalCost = productCost * row.quantity;

        response.lineItems.push({
          lineItemId: row.lineItemId,
          productId: row.productId,
          quantity: row.quantity,
          invoiceDate: first.invoiceDate,
          productName: row.productName,
          productCost,
          totalCost,
        });
      }
    }

    res.json(response);
  } catch (err) {
    console.error("ORDER DETAILS ERROR:", err);
    res.status(500).json({ message: "Internal Server Error" });
  }
});

// create new order
app.post("/api/order/new", requireApiKey, async (req, res) => {
  const invoiceData = req.body?.invoiceData;
  const products = req.body?.products;

  if (!invoiceData || typeof invoiceData !== "object") {
    return res.status(400).json({ message: "Invalid input data" });
  }
  const { invoiceDate, customerId } = invoiceData;

  if (!invoiceDate || typeof invoiceDate !== "string") {
    return res.status(400).json({ message: "Invalid input data" });
  }
  if (!isGuid(customerId)) {
    return res.status(400).json({ message: "Invalid input data" });
  }
  if (!Array.isArray(products) || products.length === 0) {
    return res.status(400).json({ message: "Invalid input data" });
  }
  for (const p of products) {
    if (!isGuid(p.productId) || !Number.isInteger(p.quantity) || p.quantity <= 0) {
      return res.status(400).json({ message: "Invalid input data" });
    }
  }

  let transaction;
  try {
    const pool = await getPool();
    transaction = new sql.Transaction(pool);
    await transaction.begin();

    // check if customer already exists 
    const customerCheck = await new sql.Request(transaction)
      .input("customerId", sql.UniqueIdentifier, customerId)
      .query(`SELECT customerId FROM dbo.Customers WHERE customerId = @customerId`);

    if (customerCheck.recordset.length === 0) {
      await transaction.rollback();
      return res.status(404).json({ message: "Not Found" });
    }

    // generate next invoiceNumber
    const nextInvRes = await new sql.Request(transaction).query(`
      SELECT ISNULL(MAX(invoiceNumber), 0) + 1 AS nextInvoiceNumber
      FROM dbo.Orders
    `);
    const invoiceNumber = nextInvRes.recordset[0].nextInvoiceNumber;

    // insert order
    await new sql.Request(transaction)
      .input("invoiceNumber", sql.Int, invoiceNumber)
      .input("invoiceDate", sql.DateTime2(0), new Date(invoiceDate))
      .input("customerId", sql.UniqueIdentifier, customerId)
      .query(`
        INSERT INTO dbo.Orders (invoiceNumber, invoiceDate, customerId)
        VALUES (@invoiceNumber, @invoiceDate, @customerId)
      `);

    // insert line items to validate product exists 
    for (const p of products) {
      const prodCheck = await new sql.Request(transaction)
        .input("productId", sql.UniqueIdentifier, p.productId)
        .query(`SELECT productId FROM dbo.Products WHERE productId = @productId`);

      if (prodCheck.recordset.length === 0) {
        await transaction.rollback();
        return res.status(404).json({ message: "Not Found" });
      }

      await new sql.Request(transaction)
        .input("lineItemId", sql.UniqueIdentifier, sql.guid ? sql.guid() : undefined);

      // generate lineItemId in SQL 
      await new sql.Request(transaction)
        .input("invoiceNumber", sql.Int, invoiceNumber)
        .input("productId", sql.UniqueIdentifier, p.productId)
        .input("quantity", sql.Int, p.quantity)
        .query(`
          INSERT INTO dbo.LineItems (lineItemId, invoiceNumber, productId, quantity)
          VALUES (NEWID(), @invoiceNumber, @productId, @quantity)
        `);
    }

    await transaction.commit();

    return res.json(`New Invoice Added: ${invoiceNumber}`);

  } catch (err) {
    if (transaction) {
      try { await transaction.rollback(); } catch {}
    }
    console.error("ORDER NEW ERROR:", err);
    return res.status(500).json({ message: "Internal Server Error" });
  }
});

const port = Number(process.env.PORT || 5001);
app.listen(port, () => console.log(`API running on http://localhost:${port}`));
