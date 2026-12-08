require('dotenv').config(); // ⭐ ต้องอยู่บรรทัดแรกสุด!

const express = require('express');
const cors = require('cors');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { Rcon } = require('rcon-client');
const axios = require('axios');
const multer = require('multer');
const FormData = require('form-data');
const fs = require('fs');
const path = require('path');
const { Op } = require('sequelize');

const app = express();

const Item = require('./model/item');
const User = require('./model/user');
const Ranks = require('./model/ranks');
const Productss = require('./fc/product');
const product = require('./model/product');
const Promotions = require('./model/promotions');
const Checkpromotions = require('./model/checkpromotions');
const Code = require('./model/code');
const News = require('./model/new');
const Shop = require('./fc/shop/shop');
const blacklist = [];
const bodyParser = require('body-parser');
const twApi = require('@opecgame/twapi');
const { Webhook, MessageBuilder } = require('discord-webhook-node');
const hook = new Webhook("https://discord.com/api/webhooks/1554755101019734056/dhvHMcZyajSNEU_icWbhBZgjg7jd5XIgln-bs5nK7uKS1n6YMPJ7Q9-RAb7YpSI3hQpl");
const promotions = require('./fc/Promotions');
const Backend = require('./model/backend');
const IsCode = require('./model/iscode');

// ตรวจสอบว่าโหลด env สำเร็จ
console.log('✅ IMAGEURL:', process.env.IMAGEURL);
console.log('✅ TEST:', process.env.TEST);

const { connect, sync } = require('./database');
const e = require('express');
async function initDB() {
    await connect();
    await sync();
}
initDB();


const corsOptions = {
    origin: [
        "https://store.rebirthmc.online",
        "http://localhost:4000"
    ],
    credentials: true
};

app.use(cors(corsOptions));
app.use(express.json({ limit: '50mb' }));


const playersRouter = require("./poje/players");

app.use("/api/players", playersRouter);

app.get('/getcode', (req, res) => {
    Code.findAll().then(codes => {
        res.json(codes);
    }).catch(err => {
        res.status(500).json({ status: false, error: 'Server error' });
    });
}); 

app.post('/code', async (req, res) => {
  try {
    const { userId, equal } = req.body;

    const user = await User.findByPk(userId);
    if (!user) {
      return res.status(404).json({ status: false, message: "ไม่พบผู้ใช้" });
    }

    const code = await Code.findOne({ where: { equal } });
    if (!code) {
      return res.json({ status: false, message: "ไม่พบโค้ดในระบบ" });
    }


    const alreadyUsed = await IsCode.findOne({
      where: { username: user.username, equal },
    });
    if (alreadyUsed) {
      return res.json({ status: false, message: "คุณใช้โค้ดนี้ไปแล้ว" });
    }


    if (code.point > 0) {
      user.point += code.point;
      await user.save();

      await IsCode.create({ username: user.username, equal: code.equal });

      return res.json({
        status: true,
        message: "แลกโค้ดสำเร็จ",
        newPoint: user.point,
      });
    }

    try {
      const rcon = await Rcon.connect({
        host: process.env.RCON_HOST,
        port: Number(process.env.RCON_PORT),
        password: process.env.RCON_PASSWORD,
      });

      const rankCommand = code.command.replace(/%player%/g, user.username);

      await rcon.send(rankCommand);
      await rcon.end();

      await IsCode.create({ username: user.username, equal: code.equal });

      return res.json({ status: true, message: "แลกโค้ดสำเร็จ" });
    } catch (error) {
      console.error("RCON Error:", error);
      return res.status(500).json({
        status: false,
        message: "เชื่อมต่อ RCON ไม่ได้ (เซิร์ฟเวอร์อาจปิด)",
      });
    }
  } catch (error) {
    console.error(error);
    return res.status(500).json({ status: false, error: "Server error" });
  }
});

app.put('/admin/code/:id', async (req, res) => {
  try {
    const id = req.params.id;
    const { command, point, equal } = req.body;

    const cod = await Code.findByPk(id);
    if (!cod) {
      return res.status(404).json({ status: false, message: 'Code not found' });
    }

    // ✅ อัปเดตข้อมูลในแถวนี้โดยตรง
    await cod.update({
      command,
      point,
      equal
    });

    res.json({ status: true, message: 'อัปเดตโค้ดสำเร็จ', data: cod });
  } catch (error) {
    console.error(error);
    res.status(500).json({ status: false, message: 'เกิดข้อผิดพลาดในเซิร์ฟเวอร์' });
  }
});

app.post('/admin/code', async (req, res) => {
    try {
        const { command, point, equal } = req.body;

        const newCode = await Code.create({
            command,
            point,
            equal
        });

        res.json({ status: true, message: 'สร้างโค้ดสำเร็จ', data: newCode });
    } catch (error) {
        console.error(error);
        res.status(500).json({ status: false, message: 'เกิดข้อผิดพลาดในเซิร์ฟเวอร์' });
    }
});

app.get('/', async (req, res) => {
    try {
        const users = await User.findAll({
            attributes: ['id','username', 'point', 'RP', 'realname']
        });
        res.json(users);
        console.log(process.env.TEST);
    } catch (error) {
        res.status(500).json({ status: false, error: 'Server error' });
    }
});

app.get('/rank_set', async (req, res) => {
    try {
        const users = await product.findAll({
            attributes: ['rank_id']
        });
        // filter เฉพาะที่ไม่ใช่ 0 แล้ว map ให้ key เป็น id
        const result = users.filter(u => u.rank_id !== 0).map(u => ({ id: u.rank_id }));
        res.json(result);
        console.log(process.env.TEST);
    } catch (error) {
        res.status(500).json({ status: false, error: 'Server error' });
    }
});

app.post('/login', async (req, res) => {
    const { username, password } = req.body;

    const user = await User.findOne({ where: { username } });
    if (!user) {
        return res.status(404).json({ status: false, error: 'ไม่พบบัญชีผู้ใช้' });
    }

    const passwordMatch = await bcrypt.compare(password, user.password);
    if (!passwordMatch) {
        return res.status(401).json({ status: false, error: 'รหัสผ่านไม่ถูกต้อง' });
    }

    const token = jwt.sign({ realname: user.realname }, 'secret', { expiresIn: '1d' });
    res.status(200).json({
        status: true,
        data: token,
        message: "เข้าสู่ระบบสำเร็จ",
        user: {
            token,
            id: user.id,
            username: user.username,
            realname: user.realname,
            point: user.point,
            RP: user.RP
        }
    });
});
app.post('/code/dl/:id', async (req, res) => {
    const id = req.params.id;
    const cod = await Code.findByPk(id);
    if (cod) {
        await cod.destroy();  
    }
});

app.get('/user/:token', async (req, res) => {
    const token = req.params.token;
    jwt.verify(token, 'secret', async (err, decoded) => {
        if (err) return res.status(401).json({ status: false, error: 'Invalid token' });

        try {
            const user = await User.findOne({ where: { realname: decoded.realname } });
            if (!user) return res.status(404).json({ status: false, error: 'User not found' });

            const { id, username, realname, point, RP } = user;
            return res.status(200).json({ status: true, data: { id, username, realname, point, RP } });
        } catch (error) {
            return res.status(500).json({ status: false, error: 'Server error' });
        }
    });
});


app.post("/buy", async (req, res) => {
    const { Id, userId, quantity, idrank, rankup, type } = req.body;
    if (!Number.isInteger(quantity) || quantity <= 0) {
        return res.status(400).json({ status: false, message: "จำนวนต้องเป็นเลขจำนวนเต็มมากกว่า 0" });
    }

    const user = await User.findByPk(userId);
    if (!user) return res.status(404).json({ status: false, message: "User not found" });

    if (type === 'ยศ') {
        if (!Id) return res.status(400).json({ status: false, message: "Missing rank Id" });

        const rank = await product.findByPk(Id);
        if (!rank) return res.status(404).json({ status: false, message: "Rank not found" });

        const totalPrice = rank.price * quantity;
        if (user.point < totalPrice) {
            return res.json({ status: false, message: "คุณมี point ไม่พอ" });
        }

        // เงื่อนไข: ซื้อได้เฉพาะยศถัดไปทีละขั้น หรืออัปเกรดข้ามขั้นถ้า rankup > user.rank
      if (idrank === user.rank) {
          return res.status(400).json({
              status: false,
              message: "คุณมียศนี้อยู่แล้ว"
          });
      }
      else if (rankup + 1 === user.rank) {
          return res.status(400).json({
              status: false,
              message: "คุณมียศนี้อยู่แล้ว"
          });
      }
      else if (user.rank + 2 <= rankup + 1) {
          return res.status(400).json({
              status: false,
              message: "ไม่สามารถซื้อข้ามขั้นยศได้"
          });
      }else if (idrank > user.rank) {

        try {
            const rcon = await Rcon.connect({ host: process.env.RCON_HOST, port: Number(process.env.RCON_PORT), password: process.env.RCON_PASSWORD });
            const rankCommand = rank.command.replace("%player%", user.realname).replace("%q%", quantity);
            await rcon.send(rankCommand);
            await rcon.end();

            user.point -= totalPrice;
            user.rank = idrank;
            await user.save();

            return res.json({ status: true, message: "คุณซื้อสำเร็จ", newPoint: user.point });
        } catch (error) {
            console.error("RCON Error:", error);
            return res.status(500).json({ status: false, message: "เซิฟไม่ได้ออนไลน์" });
      }
      } else if (rankup >= user.rank) {
        if (!rankup < user.rank) {
      try {
        if (!rankup -1 < user.rank) {
            const rcon = await Rcon.connect({ host: process.env.RCON_HOST, port: Number(process.env.RCON_PORT), password: process.env.RCON_PASSWORD });
            const rankCommand = rank.command.replace("%player%", user.realname).replace("%q%", quantity);
            await rcon.send(rankCommand);
            await rcon.end();

            user.point -= totalPrice;
            user.rank = rankup + 1;
            await user.save();

            return res.json({ status: true, message: "คุณซื้อสำเร็จ", newPoint: user.point });
        }
        } catch (error) {
            console.error("RCON Error:", error);
            return res.status(500).json({ status: false, message: "เซิฟไม่ได้ออนไลน์" });
        }
      }
      }
    } else {
        // ซื้อไอเทมทั่วไป
        if (!Id) return res.status(400).json({ status: false, message: "Missing item Id" });

        const item = await product.findByPk(Id);
        if (!item) return res.status(404).json({ status: false, message: "Item not found" });

        const totalPrice = item.price * quantity;
        if (user.point < totalPrice) {
            return res.status(400).json({ status: false, message: "คุณมี point ไม่พอ" });
        }

        try {
            const rcon = await Rcon.connect({ host: process.env.RCON_HOST, port: Number(process.env.RCON_PORT), password: process.env.RCON_PASSWORD });
            const itemCommand = item.command
            .replace(/%player%/g, user.realname)
            .replace(/%q%/g, quantity);
            await rcon.send(itemCommand);
            rcon.end();

            user.point -= totalPrice;
            await user.save();

            return res.json({ status: true, message: "คุณซื้อสำเร็จ", newPoint: user.point });
        } catch (error) {
            console.error("RCON Error:", error);
            return res.status(500).json({ status: false, message: "เซิฟไม่ได้ออนไลน์" });
        }
    }
});


app.post("/git", async (req, res) => {
    const { Id, userId, quantity, idrank, rankup, type, ppgive } = req.body;

    // เช็ค quantity
    if (!Number.isInteger(quantity) || quantity <= 0) {
        return res.status(400).json({ status: false, message: "จำนวนต้องเป็นเลขจำนวนเต็มมากกว่า 0" });
    }

    const user = await User.findByPk(userId);
    const pgive = await User.findByPk(ppgive);
    if (!user) return res.status(404).json({ status: false, message: "User not found" });

    if (type === 'ยศ') {
        if (!Id) return res.status(400).json({ status: false, message: "Missing rank Id" });

        const rank = await product.findByPk(Id);
        if (!rank) return res.status(404).json({ status: false, message: "Rank not found" });

        const totalPrice = rank.price * quantity;
        if (pgive.point < totalPrice) {
            return res.json({ status: false, message: "คุณมี point ไม่พอ" });
        }

        // เงื่อนไข: ซื้อได้เฉพาะยศถัดไปทีละขั้น หรืออัปเกรดข้ามขั้นถ้า rankup > pgive.rank
        const shouldUpgrade = (idrank > 0 && idrank === user.rank + 1) || (idrank === 0 && rankup === user.rank);
        if (!shouldUpgrade) {
            return res.json({ status: false, message: "เกิดข้อผิดพลาดในการชำระเงิน (ซื้อได้เฉพาะยศถัดไปทีละขั้น หรืออัปเกรดข้ามขั้น)" });
        }

        try {
            const rcon = await Rcon.connect({ host: process.env.RCON_HOST, port: Number(process.env.RCON_PORT), password: process.env.RCON_PASSWORD });
            const rankCommand = rank.command.replace("%player%", user.username).replace("%q%", quantity);
            await rcon.send(rankCommand);
            await rcon.end();

            pgive.point -= totalPrice;
            user.rank = idrank > 0 ? idrank : user.rank + 1;
            await user.save();
            await pgive.save();

            return res.json({ status: true, message: "คุณซื้อสำเร็จ", newPoint: pgive.point });
        } catch (error) {
            console.error("RCON Error:", error);
            return res.status(500).json({ status: false, message: "เซิฟไม่ได้ออนไลน์" });
        }
    } else {
        // ซื้อไอเทมทั่วไป
        if (!Id) return res.status(400).json({ status: false, message: "Missing item Id" });

        const item = await product.findByPk(Id);
        if (!item) return res.status(404).json({ status: false, message: "Item not found" });

        const totalPrice = item.price * quantity;
        if (pgive.point < totalPrice) {
            return res.status(400).json({ status: false, message: "คุณมี point ไม่พอ" });
        }

        try {
            const rcon = await Rcon.connect({ host: process.env.RCON_HOST, port: Number(process.env.RCON_PORT), password: process.env.RCON_PASSWORD });
            const itemCommand = item.command
            .replace(/%player%/g, user.realname)
            .replace(/%q%/g, quantity);
            await rcon.send(itemCommand);
            await rcon.end();

            pgive.point -= totalPrice;
            await pgive.save();

            return res.json({ status: true, message: "คุณซื้อสำเร็จ", newPoint: pgive.point });
        } catch (error) {
            console.error("RCON Error:", error);
            return res.status(500).json({ status: false, message: "เซิฟไม่ได้ออนไลน์" });
        }
    }
});
// วางไว้เหนือ route (นอกฟังก์ชัน)
const processingPromo = new Set();

app.post("/getpromotion", async (req, res) => {
    const { promotionsid, userId } = req.body;

    // กดรัว: ถ้ากำลังประมวลผลของคนนี้+โปรนี้อยู่ ให้เด้งออกทันที
    const lockKey = `${userId}:${promotionsid}`;
    if (processingPromo.has(lockKey)) {
        return res.status(429).json({ status: false, message: "กำลังดำเนินการ กรุณารอสักครู่" });
    }
    processingPromo.add(lockKey);

    try {
        const user = await User.findByPk(userId);
        if (!user) return res.status(404).json({ status: false, message: "User not found" });

        const promotion = await Promotions.findByPk(promotionsid);
        if (!promotion) return res.status(404).json({ status: false, message: "Promotion not found" });

        if (user.RP < promotion.rplimited) {
            return res.status(400).json({ status: false, message: "คุณมี RP ไม่พอ" });
        }

        // เช็คว่ารับไปแล้วหรือยัง
        const already = await Checkpromotions.findOne({
            where: { name: user.username, promotionsid }
        });
        if (already) {
            return res.status(400).json({ status: false, message: "คุณรับโปรโมชั่นนี้ไปแล้ว" });
        }

        // สร้าง record ก่อนส่งของ (จองสิทธิ์)
        const record = await Checkpromotions.create({
            name: user.username,
            promotionsid: promotionsid,
        });

        let rcon;
        try {
            rcon = await Rcon.connect({ host: process.env.RCON_HOST, port: Number(process.env.RCON_PORT), password: process.env.RCON_PASSWORD });
            const promotionCommand = promotion.command.replace("%player%", user.username);
            await rcon.send(promotionCommand);
        } catch (err) {
            console.error("rcon error:", err);
            await record.destroy(); // ส่งไม่สำเร็จ คืนสิทธิ์
            return res.status(500).json({ status: false, message: "ส่งของไม่สำเร็จ ลองใหม่อีกครั้ง" });
        } finally {
            if (rcon) await rcon.end().catch(() => {});
        }

        return res.json({ status: true, message: "คุณรับสิทธิ์สำเร็จ" });
    } catch (err) {
        console.error("getpromotion error:", err);
        return res.status(500).json({ status: false, message: "เกิดข้อผิดพลาด" });
    } finally {
        processingPromo.delete(lockKey);
    }
});

app.get('/promotions/:username', async (req, res) => {
    const username = req.params.username;

    // 1. ดึง id โปรโมชั่นที่ username นี้เคยรับไปแล้ว
    const received = await Checkpromotions.findAll({
        where: { name: username },
        attributes: ['promotionsid']
    });
    // แปลงเป็น array ของ id
    const receivedIds = received.map(r => r.promotionsid);

    // 2. ดึงโปรโมชั่นทั้งหมดที่ยังไม่เคยรับ
    const promotionsList = await Promotions.findAll({
        where: {
            id: { [Op.notIn]: receivedIds }
        }
    });

    // 3. แปลง path เป็น full URL
    const promotionsWithFullUrl = promotionsList.map(promotion => {
        const promotionData = promotion.toJSON();
        if (promotionData.img) {
            promotionData.img = `${process.env.IMAGEURL}/${promotionData.img}`;
        }
        return promotionData;
    });

    res.json(promotionsWithFullUrl);
});
app.get('/news', async (req, res) => {
    const news = await News.findAll();
    res.json(news);
});

app.get('/Item', async (req, res) => {
    const item = await Item.findAll();
    res.json(item);
});

app.get('/ranks', async (req, res) => {
    const rank = await Ranks.findAll();
    res.json(rank);
});

app.get('/backend', async (req, res) => {
    const backend = await Backend.findAll();
    res.json(backend);
});


app.use('/shop', Shop);

// เพิ่ม route สำหรับเข้าถึงไฟล์ภาพ
app.use('/uploads', express.static('uploads'));
app.use('/promotions', promotions);
app.use('/product', Productss);

app.use(express.json({ limit: '50mb' }));

async function getWallet(code) {
    try {
        const phoneNumber = process.env.phoneNumber;
        const tw = await twApi(code, phoneNumber);
        let result;
        switch (tw.status.code) {
            case "SUCCESS":
                result = { status: 'SUCCESS', amount: tw.data.my_ticket.amount_baht };
                break;
            case "CANNOT_GET_OWN_VOUCHER":
                result = { status: 'FAIL', reason: 'รับซองตัวเองไม่ได้' };
                break;
            case "TARGET_USER_NOT_FOUND":
                result = { status: 'FAIL', reason: 'ไม่พบเบอร์นี้ในระบบ' };
                break;
            case "INTERNAL_ERROR":
                result = { status: 'FAIL', reason: 'ไม่พบซองนี้ในระบบ หรือ URL ผิด' };
                break;
            case "VOUCHER_OUT_OF_STOCK":
                result = { status: 'FAIL', reason: 'มีคนรับไปแล้ว' };
                break;
            case "VOUCHER_NOT_FOUND":
                result = { status: 'FAIL', reason: 'ไม่พบซองในระบบ' };
                break;
            case "VOUCHER_EXPIRED":
                result = { status: 'FAIL', reason: 'ซองวอเลทนี้หมดอายุแล้ว' };
                break;
            default:
                result = { status: 'FAIL', reason: 'เกิดข้อผิดพลาดที่ไม่ทราบสาเหตุ' };
                break;
        }
        return result;
    } catch (error) {
        return { status: 'FAIL', reason: error.message || 'An unexpected error occurred' };
    }
}

function calculateDiamonds(amount) {
    return Math.floor(amount * process.env.rate);
}

app.post('/redeem', async (req, res) => {
    const { playerName, code, userId } = req.body;
    const user = await User.findByPk(userId);
    if (!playerName || !code || !userId) {
        return res.status(400).json({ 
            status: 'FAIL', 
            reason: 'Missing required fields',
        });
    }

    try {
        const result = await getWallet(code); 
        if (result.status === 'SUCCESS') {
            const points = calculateDiamonds(result.amount);
            const amount = Number(result.amount);
            user.point += points;
            user.RP += amount;
            await user.save();

            const embed = new MessageBuilder()
            .setTitle('ผู้เล่น ' + playerName)
            .setDescription('ได้เติมเงินจำนวน ' + result.amount + ' บาท ได้รับพอยท์จำนวน ' + points + ' พอยท์ ผ่านTrueWallet')
            .setTimestamp();
            
            hook.send(embed);
            
            res.json({ 
                status: 'SUCCESS', 
                message: 'เติมเงินสำเร็จ',
                amount: result.amount,
                points: points
            });
        } else {
            res.status(400).json({ 
                status: 'FAIL',
                reason: result.reason || 'Unknown error',
                errorDetails: result
            });
        }
    } catch (error) {
        console.error('API Error:', error);
        res.status(500).json({ 
            status: 'FAIL', 
            reason: 'Internal Server Error',
            error: error.message
        });
    }
});

const storage = multer.memoryStorage();
const upload = multer({ storage });

const SLIPOK_JSON_PATH = path.join(__dirname, 'slipok.json');

const SLIPOK_BRANCH_ID = process.env.SLIPOK_BRANCH_ID;
const SLIPOK_API_KEY = process.env.SLIPOK_API_KEY;


// ==============================
// อ่านประวัติสลิป
// ==============================

function readSlipokJson() {
    try {
        if (!fs.existsSync(SLIPOK_JSON_PATH)) {
            return [];
        }

        const data = fs.readFileSync(SLIPOK_JSON_PATH, 'utf8');
        const result = JSON.parse(data);

        if (!Array.isArray(result)) {
            throw new Error('ข้อมูล slipok.json ไม่ถูกต้อง');
        }

        return result;

    } catch (error) {
        console.error('Read slipok.json Error:', error.message);
        throw error;
    }
}


// ==============================
// บันทึกประวัติสลิป
// ==============================

function writeSlipokJson(data) {
    const tempPath = SLIPOK_JSON_PATH + '.tmp';

    fs.writeFileSync(
        tempPath,
        JSON.stringify(data, null, 2),
        'utf8'
    );

    fs.renameSync(tempPath, SLIPOK_JSON_PATH);
}


// ==============================
// API SLIPOK
// ==============================

app.post('/slipok', upload.single('files'), async (req, res) => {

    try {

        const file = req.file;
        const {
            playerName = '-',
            userId
        } = req.body;


        // ตรวจสอบการตั้งค่า API
        if (!SLIPOK_BRANCH_ID || !SLIPOK_API_KEY) {
            return res.status(500).json({
                status: 'FAIL',
                reason: 'ยังไม่ได้ตั้งค่า SlipOK API'
            });
        }


        // ตรวจสอบไฟล์
        if (!file) {
            return res.status(400).json({
                status: 'FAIL',
                reason: 'กรุณาอัปโหลดรูปสลิป'
            });
        }


        // ตรวจสอบ User ID
        if (!userId) {
            return res.status(400).json({
                status: 'FAIL',
                reason: 'Missing userId'
            });
        }


        // ค้นหาผู้เล่น
        const user = await User.findByPk(userId);

        if (!user) {
            return res.status(404).json({
                status: 'FAIL',
                reason: 'User not found'
            });
        }


        // ==============================
        // ส่งข้อมูลไป SlipOK
        // ==============================

        const formData = new FormData();

        formData.append('files', file.buffer, {
            filename: file.originalname,
            contentType: file.mimetype
        });

        // เปิดตรวจสอบบัญชีผู้รับและสลิปซ้ำ
        formData.append('log', 'true');


        const response = await axios.post(
            `https://api.slipok.com/api/line/apikey/${SLIPOK_BRANCH_ID}`,
            formData,
            {
                headers: {
                    ...formData.getHeaders(),
                    'x-authorization': SLIPOK_API_KEY
                },
                timeout: 30000
            }
        );


        const slipData = response.data;
        const data = slipData?.data;


        console.log(
            'SlipOK Response:',
            JSON.stringify(slipData, null, 2)
        );


        // ==============================
        // ตรวจสอบผลลัพธ์ API
        // ==============================

        if (
            slipData?.success !== true ||
            data?.success !== true
        ) {
            return res.status(400).json({
                status: 'FAIL',
                reason: 'สลิปไม่ผ่านการตรวจสอบ',
                slipData
            });
        }


        // ==============================
        // อ่านข้อมูลสลิป
        // ==============================

        const transRef = data.transRef;
        const amount = Number(data.amount);

        const sender = data.sender?.displayName || '-';
        const receiver = data.receiver?.displayName || '-';

        const dateTime = data.transTimestamp || null;


        if (!transRef) {
            return res.status(400).json({
                status: 'FAIL',
                reason: 'ไม่พบหมายเลขอ้างอิงสลิป'
            });
        }


        if (!Number.isFinite(amount) || amount <= 0) {
            return res.status(400).json({
                status: 'FAIL',
                reason: 'จำนวนเงินไม่ถูกต้อง'
            });
        }


        // ==============================
        // ตรวจสอบสลิปซ้ำในเว็บไซต์
        // ==============================

        const uploaded = readSlipokJson();

        const isDuplicate = uploaded.some(
            item => item.transRef === transRef
        );

        if (isDuplicate) {
            return res.status(400).json({
                status: 'FAIL',
                reason: 'สลิปนี้ถูกใช้งานในเว็บไซต์แล้ว',
                transRef
            });
        }


        // ==============================
        // คำนวณแต้ม
        // ==============================

        const points = calculateDiamonds(amount);


        // ==============================
        // บันทึกประวัติก่อนเติมเงิน
        // ==============================

        const history = {
            transRef,
            amount,
            sender,
            receiver,
            dateTime,
            userId,
            playerName,
            status: 'PENDING',
            uploadedAt: new Date().toISOString()
        };

        uploaded.push(history);

        writeSlipokJson(uploaded);


        // ==============================
        // เติมเงินผู้เล่น
        // ==============================

        user.point = Number(user.point || 0) + points;
        user.RP = Number(user.RP || 0) + amount;

        await user.save();


        // ==============================
        // เปลี่ยนสถานะประวัติ
        // ==============================

        history.status = 'SUCCESS';

        try {
            writeSlipokJson(uploaded);
        } catch (saveError) {
            // เติมเงินสำเร็จแล้ว ห้ามให้ผู้เล่นส่งซ้ำ
            console.error(
                'Save SUCCESS history Error:',
                saveError.message
            );
        }


        // ==============================
        // Discord Webhook
        // ==============================

        const embed = new MessageBuilder()
            .setTitle('ผู้เล่น ' + playerName)
            .setDescription(
                `ได้เติมเงินจำนวน ${amount} บาท ${points} แต้ม ผ่านธนาคาร`
            )
            .setTimestamp();

        Promise.resolve()
            .then(() => hook.send(embed))
            .catch(error => {
                console.error(
                    'Discord Webhook Error:',
                    error.message
                );
            });


        // ==============================
        // ส่งผลลัพธ์
        // ==============================

        return res.json({
            status: 'SUCCESS',
            message: 'เติมเงินสำเร็จ',
            transRef,
            amountBaht: amount,
            points,
            newPoint: user.point
        });


    } catch (error) {

        const errorData = error.response?.data;

        console.error(
            'SlipOK Error:',
            errorData || error.message
        );


        // ==============================
        // 1012 : สลิปซ้ำ
        // ==============================

        if (errorData?.code === 1012) {
            return res.status(400).json({
                status: 'FAIL',
                code: 1012,
                reason: 'สลิปนี้ถูกใช้งานไปแล้ว',
                transRef: errorData.data?.transRef || null,
                message: errorData.message
            });
        }


        // ==============================
        // 1014 : บัญชีผู้รับไม่ตรง
        // ==============================

        if (errorData?.code === 1014) {
            return res.status(400).json({
                status: 'FAIL',
                code: 1014,
                reason: 'บัญชีผู้รับไม่ตรงกับบัญชีหลักของร้าน',
                transRef: errorData.data?.transRef || null,
                message: errorData.message
            });
        }


        // ==============================
        // 1013 : จำนวนเงินไม่ตรง
        // ==============================

        if (errorData?.code === 1013) {
            return res.status(400).json({
                status: 'FAIL',
                code: 1013,
                reason: 'จำนวนเงินไม่ตรงกับที่กำหนด',
                message: errorData.message
            });
        }


        // ==============================
        // Error อื่น ๆ
        // ==============================

        return res.status(500).json({
            status: 'FAIL',
            reason: 'เกิดข้อผิดพลาดในการตรวจสอบสลิป',
            detail: errorData?.message || error.message
        });

    }

});


// ================= ADMIN: แก้ไข user + เปลี่ยนรหัสผ่าน =================
app.put('/admin/user/:id', async (req, res) => {
  const { id } = req.params;
  const { username, point, RP, realname, newPassword, confirmPassword } = req.body;
  try {
    const user = await User.findByPk(id);
    if (!user) return res.status(404).json({ status: false, message: 'User not found' });
    if (username !== undefined) user.username = username;
    if (point !== undefined) user.point = point;
    if (RP !== undefined) user.RP = RP;
    if (realname !== undefined) user.realname = realname;
    if (newPassword || confirmPassword) {
      if (!newPassword || !confirmPassword) {
        return res.status(400).json({ status: false, message: 'กรุณากรอกรหัสผ่านใหม่และยืนยันรหัสผ่าน' });
      }
      if (newPassword !== confirmPassword) {
        return res.status(400).json({ status: false, message: 'รหัสผ่านใหม่ไม่ตรงกัน' });
      }
      if (newPassword === user.username) {
        return res.status(400).json({ status: false, message: 'รหัสผ่านใหม่ต้องไม่ตรงกับชื่อผู้ใช้' });
      }
      const saltRounds = 10;
      const hashedPassword = await bcrypt.hash(newPassword, saltRounds);
      user.password = hashedPassword;
    }
    await user.save();
    res.json({ status: true, message: 'User updated (admin)' });
  } catch (error) {
    res.status(500).json({ status: false, message: 'Server error', error: error.message });
  }
});

app.put('/user/:id', async (req, res) => {
  const { id } = req.params;
  const { username, point, RP, realname } = req.body;
  try {
    const user = await User.findByPk(id);
    if (!user) return res.status(404).json({ status: false, message: 'User not found' });
    if (username !== undefined) user.username = username;
    if (point !== undefined) user.point = point;
    if (RP !== undefined) user.RP = RP;
    if (realname !== undefined) user.realname = realname;
    await user.save();
    res.json({ status: true, message: 'User updated' });
  } catch (error) {
    res.status(500).json({ status: false, message: 'Server error', error: error.message });
  }
});



app.listen(3001, () => {
    console.log("✅ Server is running: http://localhost:3001/");
});