"use client";

import { useEffect, useState } from "react";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Modal } from "@/components/ui/modal";
import { Input } from "@/components/ui/input";
import { 
  getPOSMenuItems, 
  getPOSCategories, 
  getPOSInventory, 
  getPOSMenuItemIngredients, 
  addPOSMenuItemIngredient, 
  deletePOSMenuItemIngredient,
  addPOSMenuItem,
  togglePOSMenuItemAvailability,
  deletePOSMenuItem,
  addPOSCategory,
  deletePOSCategory,
  POSMenuItem, 
  POSCategory, 
  POSInventoryItem, 
  POSMenuItemIngredient 
} from "@/lib/pos-data";
import { Search, Plus, Edit2, CheckCircle, XCircle, Tag, Layers, Trash2, FolderPlus, Image as ImageIcon, Upload, X } from "lucide-react";

export default function AdminMenuPage() {
  const [items, setItems] = useState<POSMenuItem[]>([]);
  const [categories, setCategories] = useState<POSCategory[]>([]);
  const [inventoryList, setInventoryList] = useState<POSInventoryItem[]>([]);
  const [selectedCategory, setSelectedCategory] = useState<string>("All");
  const [searchQuery, setSearchQuery] = useState("");
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);

  // New Item State
  const [newName, setNewName] = useState("");
  const [newCategory, setNewCategory] = useState("");
  const [newPrice, setNewPrice] = useState("");
  const [newDesc, setNewDesc] = useState("");
  const [newImage, setNewImage] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [addError, setAddError] = useState<string | null>(null);

  // Recipe Modal State
  const [recipeMenuItem, setRecipeMenuItem] = useState<POSMenuItem | null>(null);
  const [ingredients, setIngredients] = useState<POSMenuItemIngredient[]>([]);
  const [selectedInvId, setSelectedInvId] = useState("");
  const [qtyRequired, setQtyRequired] = useState("");
  const [itemToDelete, setItemToDelete] = useState<POSMenuItem | null>(null);

  // Category Management State
  const [isCategoryModalOpen, setIsCategoryModalOpen] = useState(false);
  const [newCatName, setNewCatName] = useState("");
  const [categoryError, setCategoryError] = useState<string | null>(null);
  const [isAddingCategory, setIsAddingCategory] = useState(false);
  const [categoryToDelete, setCategoryToDelete] = useState<POSCategory | null>(null);

  const refreshData = async () => {
    const [fetchedItems, fetchedCats, fetchedInv] = await Promise.all([
      getPOSMenuItems(),
      getPOSCategories(),
      getPOSInventory(),
    ]);
    setItems(fetchedItems);
    setCategories(fetchedCats);
    setInventoryList(fetchedInv);
    if (!newCategory && fetchedCats.length > 0) {
      setNewCategory(fetchedCats[0].id);
    }
  };

  useEffect(() => {
    refreshData();
  }, []);

  const handleToggleAvailability = async (id: string) => {
    const item = items.find(i => i.id === id);
    if (!item) return;
    const newStatus = !item.available;
    setItems(items.map((i) => (i.id === id ? { ...i, available: newStatus } : i)));
    await togglePOSMenuItemAvailability(id, newStatus);
  };

  const handleAddItem = async () => {
    if (!newName.trim()) {
      setAddError("Please enter an item name.");
      return;
    }
    if (!newPrice.trim()) {
      setAddError("Please enter a valid price.");
      return;
    }
    const priceNum = parseInt(newPrice, 10);
    if (isNaN(priceNum) || priceNum < 0) {
      setAddError("Price must be a valid positive number.");
      return;
    }

    setIsSubmitting(true);
    setAddError(null);

    const categoryToUse = newCategory || (categories.length > 0 ? categories[0].id : null);
    
    try {
      await addPOSMenuItem({
        category_id: categoryToUse,
        name: newName.trim(),
        description: newDesc.trim() || null,
        price: priceNum,
        image: newImage || null,
      });

      setIsAddModalOpen(false);
      setNewName("");
      setNewPrice("");
      setNewDesc("");
      setNewImage(null);
      await refreshData();
    } catch (err: any) {
      setAddError(err?.message || "Failed to add menu item.");
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDeleteItem = async (id: string) => {
    setItems(items.filter(i => i.id !== id));
    await deletePOSMenuItem(id);
    await refreshData();
  };

  const openRecipeModal = async (item: POSMenuItem) => {
    setRecipeMenuItem(item);
    const fetchedIngs = await getPOSMenuItemIngredients(item.id);
    setIngredients(fetchedIngs);
  };

  const handleAddIngredient = async () => {
    if (!recipeMenuItem || !selectedInvId || !qtyRequired) return;
    const qtyNum = parseFloat(qtyRequired);
    if (isNaN(qtyNum) || qtyNum <= 0) return;

    await addPOSMenuItemIngredient(recipeMenuItem.id, selectedInvId, qtyNum);
    const updated = await getPOSMenuItemIngredients(recipeMenuItem.id);
    setIngredients(updated);
    setSelectedInvId("");
    setQtyRequired("");
  };

  const handleDeleteIngredient = async (ingId: string) => {
    if (!recipeMenuItem) return;
    await deletePOSMenuItemIngredient(ingId);
    const updated = await getPOSMenuItemIngredients(recipeMenuItem.id);
    setIngredients(updated);
  };

  const handleCreateCategory = async () => {
    if (!newCatName.trim()) {
      setCategoryError("Please enter a category name.");
      return;
    }
    const exists = categories.some(
      (c) => c.name.toLowerCase() === newCatName.trim().toLowerCase()
    );
    if (exists) {
      setCategoryError("A category with this name already exists.");
      return;
    }

    setIsAddingCategory(true);
    setCategoryError(null);
    try {
      const added = await addPOSCategory(newCatName.trim());
      setNewCatName("");
      await refreshData();
      if (!newCategory) {
        setNewCategory(added.id);
      }
    } catch (err: any) {
      setCategoryError(err?.message || "Failed to create category.");
    } finally {
      setIsAddingCategory(false);
    }
  };

  const handleDeleteCategory = async (id: string) => {
    await deletePOSCategory(id);
    setCategoryToDelete(null);
    await refreshData();
  };

  const filteredItems = items.filter((item) => {
    const matchesCat = selectedCategory === "All" || item.category_name === selectedCategory;
    const matchesSearch =
      item.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      (item.description && item.description.toLowerCase().includes(searchQuery.toLowerCase()));
    return matchesCat && matchesSearch;
  });

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-black text-white tracking-tight">Menu Management & Recipe Ingredients</h1>
          <p className="text-xs text-zinc-400">Configure menu categories, dish pricing, availability & auto-deduction recipes</p>
        </div>
        <div className="flex items-center space-x-2">
          <Button
            onClick={() => setIsCategoryModalOpen(true)}
            variant="outline"
            className="border-zinc-800 bg-zinc-900 hover:bg-zinc-800 text-zinc-200 font-bold text-xs flex items-center space-x-1.5"
          >
            <FolderPlus className="h-4 w-4 text-orange-400" />
            <span>Manage Categories</span>
          </Button>
          <Button
            onClick={() => setIsAddModalOpen(true)}
            className="bg-orange-600 hover:bg-orange-500 font-bold text-xs flex items-center space-x-1"
          >
            <Plus className="h-4 w-4" />
            <span>Add Menu Item</span>
          </Button>
        </div>
      </div>

      {/* Category Tabs & Search Bar */}
      <div className="flex flex-col sm:flex-row items-center justify-between gap-4 pb-2 border-b border-zinc-800">
        <div className="flex space-x-1 overflow-x-auto w-full sm:w-auto">
          <button
            onClick={() => setSelectedCategory("All")}
            className={`px-3.5 py-2 rounded-xl text-xs font-bold transition-all ${
              selectedCategory === "All"
                ? "bg-orange-600 text-white shadow-md shadow-orange-600/20"
                : "bg-zinc-900 text-zinc-400 hover:text-zinc-200 border border-zinc-800"
            }`}
          >
            All Items
          </button>
          {categories.map((cat) => (
            <button
              key={cat.id}
              onClick={() => setSelectedCategory(cat.name)}
              className={`px-3.5 py-2 rounded-xl text-xs font-bold transition-all whitespace-nowrap ${
                selectedCategory === cat.name
                  ? "bg-orange-600 text-white shadow-md shadow-orange-600/20"
                  : "bg-zinc-900 text-zinc-400 hover:text-zinc-200 border border-zinc-800"
              }`}
            >
              {cat.name}
            </button>
          ))}
        </div>

        <div className="w-full sm:w-64">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-zinc-500" />
            <Input
              placeholder="Search menu items..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-9 bg-zinc-900 border-zinc-800 text-xs"
            />
          </div>
        </div>
      </div>

      {/* Menu Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
        {filteredItems.map((item) => (
          <Card key={item.id} className="bg-zinc-900 border-zinc-800 overflow-hidden flex flex-col justify-between p-0">
            {item.image && (
              <div className="h-32 w-full relative overflow-hidden bg-zinc-950">
                <img 
                  src={item.image} 
                  alt={item.name} 
                  className="w-full h-full object-cover" 
                  onError={(e) => {
                    (e.target as HTMLImageElement).src = 'https://images.unsplash.com/photo-1544025162-d76694265947?auto=format&fit=crop&w=400&q=80';
                  }}
                />
                <span className="absolute top-2 right-2 px-2 py-0.5 rounded-full text-[10px] font-bold bg-zinc-950/80 backdrop-blur-md text-orange-400 border border-zinc-800">
                  {item.category_name}
                </span>
              </div>
            )}
            <div className="p-4 space-y-2 flex-1 flex flex-col justify-between">
              <div>
                <div className="flex items-start justify-between">
                  <h3 className="font-bold text-white text-sm">{item.name}</h3>
                  <span className="font-extrabold text-orange-400 text-sm">Rs. {item.price}</span>
                </div>
                {item.description && (
                  <p className="text-xs text-zinc-400 line-clamp-2 mt-1">{item.description}</p>
                )}
              </div>

              <div className="pt-3 border-t border-zinc-800/80 flex items-center justify-between gap-1.5">
                <button
                  onClick={() => handleToggleAvailability(item.id)}
                  className={`text-[11px] font-bold flex items-center space-x-1 px-2 py-1 rounded-lg transition-colors ${
                    item.available
                      ? "bg-emerald-500/10 text-emerald-400 border border-emerald-500/20"
                      : "bg-rose-500/10 text-rose-400 border border-rose-500/20"
                  }`}
                >
                  {item.available ? <CheckCircle className="h-3 w-3" /> : <XCircle className="h-3 w-3" />}
                  <span>{item.available ? "Active" : "Off"}</span>
                </button>

                <div className="flex items-center space-x-1">
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => openRecipeModal(item)}
                    className="border-zinc-800 text-zinc-300 hover:bg-zinc-800 text-[11px] font-bold flex items-center space-x-1 px-2 h-7"
                  >
                    <Layers className="h-3 w-3 text-orange-400" />
                    <span>Recipe</span>
                  </Button>

                  <Button
                    size="sm"
                    variant="ghost"
                    onClick={() => setItemToDelete(item)}
                    className="text-zinc-500 hover:text-rose-400 hover:bg-rose-500/10 p-1.5 h-7 w-7 rounded-lg"
                    title="Delete Menu Item"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </Button>
                </div>
              </div>
            </div>
          </Card>
        ))}
      </div>

      {/* Delete Item Confirmation Modal */}
      <Modal
        isOpen={!!itemToDelete}
        onClose={() => setItemToDelete(null)}
        title="Remove Menu Item"
      >
        <div className="space-y-4">
          <p className="text-xs text-zinc-300">
            Are you sure you want to permanently remove <strong className="text-white">"{itemToDelete?.name}"</strong> (Rs. {itemToDelete?.price}) from the menu?
          </p>
          <div className="p-3 rounded-xl bg-rose-500/10 border border-rose-500/20 text-xs text-rose-400 font-medium">
            ⚠️ This item will be permanently removed from Supabase and will no longer appear in POS counter registers, online ordering, or waiter terminals.
          </div>
          <div className="flex justify-end space-x-2 pt-2 border-t border-zinc-800">
            <Button variant="ghost" size="sm" onClick={() => setItemToDelete(null)}>
              Cancel
            </Button>
            <Button
              size="sm"
              variant="danger"
              onClick={async () => {
                if (itemToDelete) {
                  const id = itemToDelete.id;
                  setItemToDelete(null);
                  await handleDeleteItem(id);
                }
              }}
              className="font-bold flex items-center space-x-1.5"
            >
              <Trash2 className="h-4 w-4" />
              <span>Delete Permanently</span>
            </Button>
          </div>
        </div>
      </Modal>

      {/* Add Menu Item Modal */}
      <Modal isOpen={isAddModalOpen} onClose={() => { setIsAddModalOpen(false); setAddError(null); setNewImage(null); }} title="Add New Menu Item">
        <div className="space-y-4">
          {addError && (
            <div className="p-2.5 rounded-xl bg-rose-500/10 border border-rose-500/30 text-xs text-rose-400 font-medium">
              {addError}
            </div>
          )}

          {/* Item Photo Upload */}
          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-zinc-400 mb-1.5">
              Item Photo (Optional)
            </label>
            <div className="flex items-center space-x-3">
              {newImage ? (
                <div className="relative h-20 w-20 rounded-xl overflow-hidden border border-zinc-700 bg-zinc-950 shrink-0 group">
                  <img src={newImage} alt="Preview" className="h-full w-full object-cover" />
                  <button
                    type="button"
                    onClick={() => setNewImage(null)}
                    className="absolute top-1 right-1 p-1 rounded-full bg-black/80 hover:bg-rose-600 text-white transition-colors"
                    title="Remove image"
                  >
                    <X className="h-3 w-3" />
                  </button>
                </div>
              ) : (
                <div className="h-20 w-20 rounded-xl border border-dashed border-zinc-700 bg-zinc-950 flex flex-col items-center justify-center text-zinc-500 shrink-0">
                  <ImageIcon className="h-6 w-6 mb-1" />
                  <span className="text-[10px]">No photo</span>
                </div>
              )}

              <div className="flex-1">
                <input
                  type="file"
                  id="menu-item-photo"
                  accept="image/png, image/jpeg, image/webp"
                  className="hidden"
                  onChange={(e) => {
                    const file = e.target.files?.[0];
                    if (file) {
                      if (file.size > 5 * 1024 * 1024) {
                        setAddError("Image size must be under 5MB.");
                        return;
                      }
                      const reader = new FileReader();
                      reader.onload = (event) => {
                        const img = new Image();
                        img.onload = () => {
                          // Resize client-side to max 800x800 for optimal loading speed and storage
                          const canvas = document.createElement("canvas");
                          let width = img.width;
                          let height = img.height;
                          const maxDim = 800;
                          if (width > maxDim || height > maxDim) {
                            if (width > height) {
                              height = Math.round((height * maxDim) / width);
                              width = maxDim;
                            } else {
                              width = Math.round((width * maxDim) / height);
                              height = maxDim;
                            }
                          }
                          canvas.width = width;
                          canvas.height = height;
                          const ctx = canvas.getContext("2d");
                          ctx?.drawImage(img, 0, 0, width, height);
                          const compressedDataUrl = canvas.toDataURL("image/jpeg", 0.82);
                          setNewImage(compressedDataUrl);
                          setAddError(null);
                        };
                        img.src = event.target?.result as string;
                      };
                      reader.readAsDataURL(file);
                    }
                  }}
                />
                <label
                  htmlFor="menu-item-photo"
                  className="inline-flex items-center space-x-1.5 px-3 py-2 rounded-xl bg-zinc-900 hover:bg-zinc-800 border border-zinc-700 text-xs font-semibold text-zinc-200 cursor-pointer transition-colors"
                >
                  <Upload className="h-3.5 w-3.5 text-orange-400" />
                  <span>{newImage ? "Change Photo" : "Upload Photo"}</span>
                </label>
                <p className="text-[11px] text-zinc-500 mt-1">
                  Supports JPG, PNG, WEBP (auto-compressed for fast POS loading)
                </p>
              </div>
            </div>
          </div>

          <Input
            label="Item Name"
            placeholder="e.g. Chicken Karahi"
            value={newName}
            onChange={(e) => setNewName(e.target.value)}
          />
          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-zinc-400 mb-1.5">
              Category
            </label>
            <select
              value={newCategory}
              onChange={(e) => setNewCategory(e.target.value)}
              className="w-full bg-zinc-950 border border-zinc-800 rounded-xl px-3 py-2.5 text-sm text-zinc-100 focus:outline-none focus:ring-2 focus:ring-orange-500"
            >
              {categories.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
          </div>
          <Input
            label="Price (Rs.)"
            type="number"
            placeholder="850"
            value={newPrice}
            onChange={(e) => setNewPrice(e.target.value)}
          />
          <Input
            label="Description"
            placeholder="Brief item description..."
            value={newDesc}
            onChange={(e) => setNewDesc(e.target.value)}
          />

          <div className="flex justify-end space-x-2 pt-2">
            <Button variant="ghost" size="sm" onClick={() => { setIsAddModalOpen(false); setAddError(null); }}>
              Cancel
            </Button>
            <Button
              size="sm"
              disabled={isSubmitting}
              onClick={handleAddItem}
              className="bg-orange-600 hover:bg-orange-500 font-bold"
            >
              {isSubmitting ? "Saving..." : "Save Item"}
            </Button>
          </div>
        </div>
      </Modal>

      {/* Recipe / Ingredients Mapping Modal */}
      <Modal isOpen={!!recipeMenuItem} onClose={() => setRecipeMenuItem(null)} title={`Recipe Mapping - ${recipeMenuItem?.name}`}>
        <div className="space-y-4">
          <p className="text-xs text-zinc-400">
            Link raw inventory stock required for 1 serving of <span className="font-bold text-white">{recipeMenuItem?.name}</span>. Stock is automatically deducted when orders complete.
          </p>

          {/* Current Recipe List */}
          <div className="space-y-2 max-h-48 overflow-y-auto pr-1">
            {ingredients.length === 0 ? (
              <div className="py-6 text-center text-zinc-500 text-xs">
                No inventory ingredients mapped to this dish yet.
              </div>
            ) : (
              ingredients.map((ing) => (
                <div key={ing.id} className="p-2.5 rounded-xl bg-zinc-950 border border-zinc-800 flex items-center justify-between text-xs">
                  <div>
                    <span className="font-bold text-white">{ing.inventory_name}</span>
                    <span className="text-zinc-500 ml-2">({ing.quantity_required} {ing.unit} per serving)</span>
                  </div>
                  <button
                    onClick={() => handleDeleteIngredient(ing.id)}
                    className="p-1 rounded bg-red-500/10 hover:bg-red-500/20 text-red-400"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              ))
            )}
          </div>

          {/* Add New Recipe Ingredient Form */}
          <div className="p-3 rounded-xl bg-zinc-950 border border-zinc-800 space-y-3">
            <p className="text-xs font-bold text-orange-400 uppercase">Add Ingredient to Recipe</p>
            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="block text-[10px] text-zinc-400 mb-1 font-bold">Raw Stock Item</label>
                <select
                  value={selectedInvId}
                  onChange={(e) => setSelectedInvId(e.target.value)}
                  className="w-full bg-zinc-900 border border-zinc-800 rounded-lg p-2 text-xs text-zinc-100"
                >
                  <option value="">-- Select Inventory --</option>
                  {inventoryList.map((inv) => (
                    <option key={inv.id} value={inv.id}>
                      {inv.name} ({inv.unit})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-[10px] text-zinc-400 mb-1 font-bold">Qty per Serving</label>
                <input
                  type="number"
                  step="0.01"
                  placeholder="e.g. 0.25"
                  value={qtyRequired}
                  onChange={(e) => setQtyRequired(e.target.value)}
                  className="w-full bg-zinc-900 border border-zinc-800 rounded-lg p-2 text-xs text-zinc-100 placeholder:text-zinc-600"
                />
              </div>
            </div>

            <Button
              size="sm"
              disabled={!selectedInvId || !qtyRequired}
              onClick={handleAddIngredient}
              className="w-full bg-orange-600 hover:bg-orange-500 text-white font-bold text-xs"
            >
              Add Recipe Ingredient
            </Button>
          </div>

          <div className="flex justify-end pt-2">
            <Button size="sm" variant="ghost" onClick={() => setRecipeMenuItem(null)}>
              Close
            </Button>
          </div>
        </div>
      </Modal>

      {/* Category Management Modal */}
      <Modal
        isOpen={isCategoryModalOpen}
        onClose={() => {
          setIsCategoryModalOpen(false);
          setCategoryError(null);
          setNewCatName("");
        }}
        title="Manage Product Categories"
      >
        <div className="space-y-4">
          <p className="text-xs text-zinc-400">
            Create and organize product categories. Categories are stored in the database and appear across Admin, Cashier, and Waiter terminals.
          </p>

          {/* Add Category Form */}
          <div className="p-3 rounded-xl bg-zinc-950 border border-zinc-800 space-y-2">
            <label className="block text-xs font-semibold uppercase tracking-wider text-zinc-400">
              New Category Name
            </label>
            <div className="flex gap-2">
              <Input
                placeholder="e.g. Desserts, Beverages, Seafood..."
                value={newCatName}
                onChange={(e) => {
                  setNewCatName(e.target.value);
                  if (categoryError) setCategoryError(null);
                }}
                onKeyDown={(e) => {
                  if (e.key === "Enter") {
                    e.preventDefault();
                    handleCreateCategory();
                  }
                }}
                className="bg-zinc-900 border-zinc-800 text-xs flex-1"
              />
              <Button
                size="sm"
                onClick={handleCreateCategory}
                disabled={isAddingCategory || !newCatName.trim()}
                className="bg-orange-600 hover:bg-orange-500 text-white font-bold text-xs shrink-0 px-4"
              >
                <Plus className="h-4 w-4 mr-1" />
                <span>{isAddingCategory ? "Adding..." : "Add"}</span>
              </Button>
            </div>
            {categoryError && (
              <p className="text-xs text-rose-400 font-medium pt-1">{categoryError}</p>
            )}
          </div>

          {/* Existing Categories List */}
          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-zinc-400 mb-2">
              Existing Categories ({categories.length})
            </label>
            <div className="space-y-1.5 max-h-60 overflow-y-auto pr-1">
              {categories.map((cat) => {
                const count = items.filter((i) => i.category_id === cat.id || i.category_name === cat.name).length;
                return (
                  <div
                    key={cat.id}
                    className="p-2.5 rounded-xl bg-zinc-950 border border-zinc-800 flex items-center justify-between text-xs hover:border-zinc-700 transition-colors"
                  >
                    <div className="flex items-center space-x-2">
                      <Tag className="h-3.5 w-3.5 text-orange-400" />
                      <span className="font-bold text-zinc-100">{cat.name}</span>
                      <span className="text-[10px] px-1.5 py-0.5 rounded bg-zinc-900 text-zinc-400 border border-zinc-800">
                        {count} {count === 1 ? "item" : "items"}
                      </span>
                    </div>

                    <button
                      onClick={() => setCategoryToDelete(cat)}
                      title={`Delete category ${cat.name}`}
                      className="p-1 rounded bg-rose-500/10 hover:bg-rose-500/20 text-rose-400 transition-colors"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="flex justify-end pt-2 border-t border-zinc-800">
            <Button
              size="sm"
              variant="ghost"
              onClick={() => {
                setIsCategoryModalOpen(false);
                setCategoryError(null);
                setNewCatName("");
              }}
            >
              Done
            </Button>
          </div>
        </div>
      </Modal>

      {/* Delete Category Confirmation Modal */}
      <Modal
        isOpen={!!categoryToDelete}
        onClose={() => setCategoryToDelete(null)}
        title="Delete Category"
      >
        <div className="space-y-4">
          <p className="text-sm text-zinc-300">
            Are you sure you want to delete category{" "}
            <span className="font-bold text-white">"{categoryToDelete?.name}"</span>?
          </p>
          <div className="p-3 rounded-xl bg-rose-500/10 border border-rose-500/20 text-xs text-rose-400 font-medium">
            ⚠️ This category will be removed from Supabase and POS options. Dishes in this category won't be deleted, but will become unassigned.
          </div>
          <div className="flex justify-end space-x-2 pt-2 border-t border-zinc-800">
            <Button variant="ghost" size="sm" onClick={() => setCategoryToDelete(null)}>
              Cancel
            </Button>
            <Button
              size="sm"
              variant="danger"
              onClick={() => {
                if (categoryToDelete) {
                  handleDeleteCategory(categoryToDelete.id);
                }
              }}
              className="font-bold flex items-center space-x-1.5"
            >
              <Trash2 className="h-4 w-4" />
              <span>Delete Category</span>
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
