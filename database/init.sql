
IF NOT EXISTS (SELECT 1 FROM sys.tables WHERE name='Customers' AND schema_id=SCHEMA_ID('dbo'))
BEGIN
  CREATE TABLE dbo.Customers (
    customerId UNIQUEIDENTIFIER NOT NULL CONSTRAINT PK_Customers PRIMARY KEY,
    customerName NVARCHAR(200) NOT NULL,
    customerAddress1 NVARCHAR(200) NOT NULL,
    customerAddress2 NVARCHAR(200) NULL,
    customerCity NVARCHAR(100) NOT NULL,
    customerState NVARCHAR(50) NOT NULL,
    customerPostalCode NVARCHAR(20) NOT NULL,
    customerTelephone NVARCHAR(50) NOT NULL,
    customerContactName NVARCHAR(100) NOT NULL,
    customerEmailAddress NVARCHAR(255) NOT NULL
  );
END;
GO

IF NOT EXISTS (SELECT 1 FROM sys.tables WHERE name='Products' AND schema_id=SCHEMA_ID('dbo'))
BEGIN
  CREATE TABLE dbo.Products (
    productId UNIQUEIDENTIFIER NOT NULL CONSTRAINT PK_Products PRIMARY KEY,
    productName NVARCHAR(200) NOT NULL,
    productCost DECIMAL(10,2) NOT NULL CONSTRAINT CK_Products_ProductCost CHECK (productCost >= 0)
  );
END;
GO

IF NOT EXISTS (SELECT 1 FROM sys.tables WHERE name='Orders' AND schema_id=SCHEMA_ID('dbo'))
BEGIN
  CREATE TABLE dbo.Orders (
    invoiceNumber INT NOT NULL CONSTRAINT PK_Orders PRIMARY KEY,
    invoiceDate DATETIME2(0) NOT NULL,
    customerId UNIQUEIDENTIFIER NOT NULL
  );
END;
GO

IF NOT EXISTS (SELECT 1 FROM sys.tables WHERE name='LineItems' AND schema_id=SCHEMA_ID('dbo'))
BEGIN
  CREATE TABLE dbo.LineItems (
    lineItemId UNIQUEIDENTIFIER NOT NULL CONSTRAINT PK_LineItems PRIMARY KEY,
    invoiceNumber INT NOT NULL,
    productId UNIQUEIDENTIFIER NOT NULL,
    quantity INT NOT NULL CONSTRAINT CK_LineItems_Quantity CHECK (quantity > 0)
  );
END;
GO

-- foreign keys 

IF NOT EXISTS (SELECT 1 FROM sys.foreign_keys WHERE name='FK_Orders_Customers')
BEGIN
  ALTER TABLE dbo.Orders
  ADD CONSTRAINT FK_Orders_Customers
  FOREIGN KEY (customerId) REFERENCES dbo.Customers(customerId);
END;
GO

IF NOT EXISTS (SELECT 1 FROM sys.foreign_keys WHERE name='FK_LineItems_Orders')
BEGIN
  ALTER TABLE dbo.LineItems
  ADD CONSTRAINT FK_LineItems_Orders
  FOREIGN KEY (invoiceNumber) REFERENCES dbo.Orders(invoiceNumber);
END;
GO

IF NOT EXISTS (SELECT 1 FROM sys.foreign_keys WHERE name='FK_LineItems_Products')
BEGIN
  ALTER TABLE dbo.LineItems
  ADD CONSTRAINT FK_LineItems_Products
  FOREIGN KEY (productId) REFERENCES dbo.Products(productId);
END;
GO

-- seed data

IF NOT EXISTS (SELECT 1 FROM dbo.Customers WHERE customerId = 'AA5FD07A-05D6-460F-B8E3-6A09142F9D71')
BEGIN
  INSERT INTO dbo.Customers (
    customerId, customerName, customerAddress1, customerAddress2, customerCity, customerState,
    customerPostalCode, customerTelephone, customerContactName, customerEmailAddress
  ) VALUES (
    'AA5FD07A-05D6-460F-B8E3-6A09142F9D71',
    'Smith, LLC',
    '505 Central Avenue',
    'Suite 100',
    'San Diego',
    'CA',
    '90383',
    '619-483-0987',
    'Jane Smith',
    'email@jane.com'
  );
END;
GO

IF NOT EXISTS (SELECT 1 FROM dbo.Customers WHERE customerId = '15907644-3F44-448B-B64E-A949C529FA0B')
BEGIN
  INSERT INTO dbo.Customers (
    customerId, customerName, customerAddress1, customerAddress2, customerCity, customerState,
    customerPostalCode, customerTelephone, customerContactName, customerEmailAddress
  ) VALUES (
    '15907644-3F44-448B-B64E-A949C529FA0B',
    'Doe, Inc',
    '123 Main Street',
    NULL,
    'Los Angeles',
    'CA',
    '90010',
    '310-555-1212',
    'John Doe',
    'email@doe.com'
  );
END;
GO

IF NOT EXISTS (SELECT 1 FROM dbo.Products WHERE productId = '26812D43-CEE0-4413-9A1B-0B2EABF7E92C')
  INSERT INTO dbo.Products (productId, productName, productCost)
  VALUES ('26812D43-CEE0-4413-9A1B-0B2EABF7E92C', 'Thingie', 2.00);

IF NOT EXISTS (SELECT 1 FROM dbo.Products WHERE productId = '3C85F645-CE57-43A8-B192-7F46F8BBC273')
  INSERT INTO dbo.Products (productId, productName, productCost)
  VALUES ('3C85F645-CE57-43A8-B192-7F46F8BBC273', 'Gadget', 5.15);

IF NOT EXISTS (SELECT 1 FROM dbo.Products WHERE productId = 'A102E2B7-30D6-4AB6-B92B-8570A7E1659C')
  INSERT INTO dbo.Products (productId, productName, productCost)
  VALUES ('A102E2B7-30D6-4AB6-B92B-8570A7E1659C', 'Gizmo', 1.00);

IF NOT EXISTS (SELECT 1 FROM dbo.Products WHERE productId = '9E3EF8CE-A6FD-4C9B-AC5D-C3CB471E1E27')
  INSERT INTO dbo.Products (productId, productName, productCost)
  VALUES ('9E3EF8CE-A6FD-4C9B-AC5D-C3CB471E1E27', 'Widget', 2.50);
GO

-- seed one example order 
IF NOT EXISTS (SELECT 1 FROM dbo.Orders WHERE invoiceNumber = 5)
BEGIN
  INSERT INTO dbo.Orders (invoiceNumber, invoiceDate, customerId)
  VALUES (5, '2024-12-20T14:30:00', 'AA5FD07A-05D6-460F-B8E3-6A09142F9D71');

  INSERT INTO dbo.LineItems (lineItemId, invoiceNumber, productId, quantity)
  VALUES
    ('9D91681F-0971-4170-BBA4-1617E53E7E8C', 5, '3C85F645-CE57-43A8-B192-7F46F8BBC273', 5),
    ('91C75521-B7C5-45BB-B0C6-FDCA3A89ECD9', 5, '26812D43-CEE0-4413-9A1B-0B2EABF7E92C', 2);
END;
GO
