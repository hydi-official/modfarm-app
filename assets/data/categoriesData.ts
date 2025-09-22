// src/data/categories.ts
export type SubCategory = {
  id: string;
  name: string;
  categoryId?: string; // Add this to link subcategories to categories
};

export type Category = {
  id: string;
  name: string;
  image: any;
  quantityType: string;
  subCategories: SubCategory[];
  isFeatured: boolean;
};

export const categories: Category[] = [
  {
    id: 'cat1',
    name: 'Fruits',
    image: require('../../assets/images/fruits.jpg'),
    quantityType: 'Dozen',
    isFeatured: true,
    subCategories: [
      { id: 'sub1', name: 'Banana', categoryId: 'cat1' },
      { id: 'sub2', name: 'Orange', categoryId: 'cat1' },
      { id: 'sub3', name: 'Mango', categoryId: 'cat1' },
      { id: 'sub4', name: 'Apple', categoryId: 'cat1' },
      { id: 'sub5', name: 'Pineapple', categoryId: 'cat1' },
    ],
  },
  {
    id: 'cat2',
    name: 'Vegetables',
    image: require('../../assets/images/vegetables.jpg'),
    quantityType: 'Per Kg',
    isFeatured: true,
    subCategories: [
      { id: 'sub6', name: 'Tomato', categoryId: 'cat2' },
      { id: 'sub7', name: 'Carrot', categoryId: 'cat2' },
      { id: 'sub8', name: 'Spinach', categoryId: 'cat2' },
      { id: 'sub9', name: 'Onion', categoryId: 'cat2' },
      { id: 'sub10', name: 'Cabbage', categoryId: 'cat2' },
    ],
  },
  {
    id: 'cat3',
    name: 'Grains',
    image: require('../../assets/images/grains.jpg'),
    quantityType: 'Per Bag',
    isFeatured: true,
    subCategories: [
      { id: 'sub11', name: 'Maize', categoryId: 'cat3' },
      { id: 'sub12', name: 'Rice', categoryId: 'cat3' },
      { id: 'sub13', name: 'Wheat', categoryId: 'cat3' },
      { id: 'sub14', name: 'Millet', categoryId: 'cat3' },
      { id: 'sub15', name: 'Sorghum', categoryId: 'cat3' },
    ],
  },
  {
    id: 'cat4',
    name: 'Poultry',
    image: require('../../assets/images/poultry.jpg'),
    quantityType: 'Per Crate',
    isFeatured: false,
    subCategories: [
      { id: 'sub16', name: 'Eggs', categoryId: 'cat4' },
      { id: 'sub17', name: 'Chicken', categoryId: 'cat4' },
      { id: 'sub18', name: 'Turkey', categoryId: 'cat4' },
      { id: 'sub19', name: 'Duck', categoryId: 'cat4' },
      { id: 'sub20', name: 'Guinea Fowl', categoryId: 'cat4' },
    ],
  },
  {
    id: 'cat5',
    name: 'Dairy',
    image: require('../../assets/images/diary.jpg'),
    quantityType: 'Per Liter',
    isFeatured: true,
    subCategories: [
      { id: 'sub21', name: 'Milk', categoryId: 'cat5' },
      { id: 'sub22', name: 'Cheese', categoryId: 'cat5' },
      { id: 'sub23', name: 'Yogurt', categoryId: 'cat5' },
      { id: 'sub24', name: 'Butter', categoryId: 'cat5' },
      { id: 'sub25', name: 'Cream', categoryId: 'cat5' },
    ],
  },
  {
    id: 'cat6',
    name: 'Meat',
    image: require('../../assets/images/meat.jpg'),
    quantityType: 'Per Kg',
    isFeatured: false,
    subCategories: [
      { id: 'sub26', name: 'Beef', categoryId: 'cat6' },
      { id: 'sub27', name: 'Mutton', categoryId: 'cat6' },
      { id: 'sub28', name: 'Pork', categoryId: 'cat6' },
      { id: 'sub29', name: 'Goat Meat', categoryId: 'cat6' },
      { id: 'sub30', name: 'Fish', categoryId: 'cat6' },
    ],
  },
  {
    id: 'cat7',
    name: 'Spices & Herbs',
    image: require('../../assets/images/spice.jpg'),
    quantityType: 'Per Pack',
    isFeatured: true,
    subCategories: [
      { id: 'sub31', name: 'Ginger', categoryId: 'cat7' },
      { id: 'sub32', name: 'Garlic', categoryId: 'cat7' },
      { id: 'sub33', name: 'Pepper', categoryId: 'cat7' },
      { id: 'sub34', name: 'Turmeric', categoryId: 'cat7' },
      { id: 'sub35', name: 'Coriander', categoryId: 'cat7' },
    ],
  },
  {
    id: 'cat8',
    name: 'Legumes',
    image: require('../../assets/images/legumes.jpg'),
    quantityType: 'Per Kg',
    isFeatured: false,
    subCategories: [
      { id: 'sub36', name: 'Beans', categoryId: 'cat8' },
      { id: 'sub37', name: 'Cowpeas', categoryId: 'cat8' },
      { id: 'sub38', name: 'Groundnuts', categoryId: 'cat8' },
      { id: 'sub39', name: 'Soybean', categoryId: 'cat8' },
      { id: 'sub40', name: 'Lentils', categoryId: 'cat8' },
    ],
  },
];

// Export flattened subcategories array for easier filtering
export const subCategories: SubCategory[] = categories.flatMap(category => 
  category.subCategories.map(sub => ({
    ...sub,
    categoryId: category.id
  }))
);