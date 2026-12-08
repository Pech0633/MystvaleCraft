//model/promotions.js
const { DataTypes } = require('sequelize');
const { sequelize } = require('../database'); // ✅ นำเข้า sequelize อย่างถูกต้อง

const Checkpromotions = sequelize.define(
  "checkpromotions",
  {
    id: {
      type: DataTypes.INTEGER,
      primaryKey: true,
      autoIncrement: true,
    },
    promotionsid: {
      type: DataTypes.INTEGER,
      allowNull: false,
    },
    name: {
      type: DataTypes.STRING,
      allowNull: false,
    },
  },
  {
    tableName: "checkpromotions",
    timestamps: false,
    indexes: [
      { unique: true, name: "uniq_name_promo", fields: ["name", "promotionsid"] },
    ],
  }
);
module.exports = Checkpromotions;
