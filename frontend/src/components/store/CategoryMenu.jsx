import React from 'react';
import { Gift, Package } from 'lucide-react';

const CategoryMenu = ({ categories = [], activeCategory, onSelectCategory }) => {
  return (
    <div className="category-menu-container">
      <button
        onClick={() => onSelectCategory(null)}
        className={`category-pill-btn ${activeCategory === null ? 'active' : ''}`}
      >
        <Gift className="w-4 h-4" />
        <span>Tất cả quà tặng</span>
      </button>

      {categories.map((cat) => (
        <button
          key={cat._id}
          onClick={() => onSelectCategory(cat._id)}
          className={`category-pill-btn ${activeCategory === cat._id ? 'active' : ''}`}
        >
          <Package className="w-4 h-4" />
          <span>{cat.name}</span>
        </button>
      ))}
    </div>
  );
};

export default CategoryMenu;
