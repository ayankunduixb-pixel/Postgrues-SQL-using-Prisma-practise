import express from "express"
import dotenv from "dotenv"
dotenv.config()

const app = express()
app.use(express.json())
app.get("/",(req,res)=>{
    res.json("Hello from Server")
})

const PORT = process.env.PORT || 5000

app.listen(PORT,()=>{
    console.log(`server started on ${PORT}`)
    connectDb()
})


