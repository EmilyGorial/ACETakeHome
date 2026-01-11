**Overview**

This project implements a SQL Server schema and a Node.js REST API for managing customers,
products, and invoices. All endpoints and response formats match the provided reference API
exactly.

**Database Setup**

1. Create a new SQL Server database 
2. Run database/init.sql in SSMS 
3. Ensure the SQL login used by the API has db_datareader and db_datawriter permissions.

**API Configuration**

1. Create src/.env, which will have:
2. PORT=5001
3. API_KEY=dev-key
4. DB_SERVER=localhost
5. DB_DATABASE=InvoicesysV2
6. DB_USER=apiuser
7. DB_PASSWORD=your_password

**Running the API**

1. cd src
1. npm install
3. npm run dev

**Endpoints**

- GET /api/public/hello 
- GET /api/customer/viewall
- GET /api/product/viewall
- GET /api/order/viewall
- GET /api/order/vieworderdetail
- GET /api/order/details/{invoiceNumber}
- POST /api/order/new
  
**Design Notes**

- Uses GUIDs for IDs to match reference API
- Fully normalized SQL schema with constraints
- Header-based API key authentication
- Error handling follows required HTTP status codes
