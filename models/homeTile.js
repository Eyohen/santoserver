'use strict';
// An editable tile on the landing page. section 'pillar' = Faith/Identity/Heritage cards (image + title, line, body);
// section 'lookbook' = the "Wear what you believe in" photo mosaic, 'custom' = the images beside "Made for more than the everyday" (image + description only). 'about' = the photo(s) on the About page.
module.exports = (sequelize, DataTypes) => sequelize.define('HomeTile', {
  id: { type: DataTypes.UUID, defaultValue: DataTypes.UUIDV4, primaryKey: true },
  section: { type: DataTypes.STRING(20), allowNull: false },
  imageUrl: { type: DataTypes.STRING(500), allowNull: false },
  alt: { type: DataTypes.STRING(300), allowNull: false, defaultValue: '' },
  title: { type: DataTypes.STRING(80), allowNull: false, defaultValue: '' },
  line: { type: DataTypes.STRING(200), allowNull: false, defaultValue: '' },
  body: { type: DataTypes.TEXT, allowNull: false, defaultValue: '' },
  sortOrder: { type: DataTypes.INTEGER, allowNull: false, defaultValue: 0 },
  isActive: { type: DataTypes.BOOLEAN, defaultValue: true },
});
