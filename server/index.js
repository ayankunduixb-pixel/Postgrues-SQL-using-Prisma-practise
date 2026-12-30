import express from "express"
import dotenv from "dotenv"
import { connectDb } from "./config/db.js"
import productRouter from "./routes/product.route.js"
dotenv.config()

const app = express()
app.use(express.json())
app.get("/",(req,res)=>{
    res.json("Hello from Server")
})

app.use("/product",productRouter)

const PORT = process.env.PORT || 5000

app.listen(PORT,()=>{
    console.log(`server started on ${PORT}`)
    connectDb();
})


