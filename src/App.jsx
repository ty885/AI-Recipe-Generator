import React, { useState } from 'react';
import { ChefHat, Plus, X, Loader2, ShoppingCart, Sparkles, Moon, Sun, Salad, Drumstick, Wheat, Milk, ArrowLeft } from 'lucide-react';
import './App.css';

const API_KEY = import.meta.env.VITE_OPENAI_API_KEY;

export default function RecipeGenerator() {
  const [ingredients, setIngredients] = useState([]);
  const [currentIngredient, setCurrentIngredient] = useState('');
  const [recipes, setRecipes] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [groceryList, setGroceryList] = useState([]);
  const [showGroceryList, setShowGroceryList] = useState(false);
  const [darkMode, setDarkMode] = useState(false);
  const [dietaryFilters, setDietaryFilters] = useState([]);
  const [selectedRecipe, setSelectedRecipe] = useState(null);
  const [singleRecipeGroceryList, setSingleRecipeGroceryList] = useState([]);
  const [showSingleGroceryList, setShowSingleGroceryList] = useState(false);
  const [loadingSingleGrocery, setLoadingSingleGrocery] = useState(false);

  const addIngredient = () => {
    if (currentIngredient.trim() && !ingredients.includes(currentIngredient.trim())) {
      setIngredients([...ingredients, currentIngredient.trim()]);
      setCurrentIngredient('');
    }
  };

  const removeIngredient = (ingredient) => {
    setIngredients(ingredients.filter(i => i !== ingredient));
  };

  const toggleDietaryFilter = (filter) => {
    if (dietaryFilters.includes(filter)) {
      setDietaryFilters(dietaryFilters.filter(f => f !== filter));
    } else {
      setDietaryFilters([...dietaryFilters, filter]);
    }
  };

  const generateRecipes = async () => {
    if (ingredients.length === 0) {
      setError('Please add at least one ingredient');
      return;
    }

    if (!API_KEY) {
      setError('API key not found. Please check your .env file.');
      return;
    }

    setLoading(true);
    setError('');
    setRecipes([]);
    setSelectedRecipe(null);

    try {
      let dietaryInstructions = '';
      
      if (dietaryFilters.length > 0) {
        dietaryInstructions = ' IMPORTANT DIETARY REQUIREMENTS: ';
        
        if (dietaryFilters.includes('low-calorie')) {
          dietaryInstructions += 'Make recipes LOW CALORIE (under 400 calories per serving). ';
        }
        if (dietaryFilters.includes('high-protein')) {
          dietaryInstructions += 'Make recipes HIGH PROTEIN (at least 25g protein per serving). ';
        }
        if (dietaryFilters.includes('gluten-free')) {
          dietaryInstructions += 'Make recipes GLUTEN-FREE (no wheat, barley, rye, or regular pasta/bread). Use gluten-free alternatives. ';
        }
        if (dietaryFilters.includes('dairy-free')) {
          dietaryInstructions += 'Make recipes DAIRY-FREE (no milk, cheese, butter, cream, yogurt). Use dairy-free alternatives like almond milk, coconut milk, or vegan butter. ';
        }
        
        dietaryInstructions += 'Include nutritional info in the description.';
      }

      const response = await fetch('https://api.openai.com/v1/chat/completions', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${API_KEY}`
        },
        body: JSON.stringify({
          model: 'gpt-3.5-turbo',
          messages: [
            {
              role: 'system',
              content: 'You are a helpful chef assistant. Generate creative recipes based on the ingredients provided. Return recipes in JSON format only.'
            },
            {
              role: 'user',
              content: `Generate 3 different creative and delicious recipes using these ingredients: ${ingredients.join(', ')}.${dietaryInstructions}

Return ONLY a valid JSON array with this exact structure (no markdown, no backticks, no extra text):
[
  {
    "name": "Recipe Name",
    "description": "Brief appetizing description with nutritional info",
    "ingredients": ["2 cups ingredient 1", "1 tbsp ingredient 2", "ingredient 3 to taste"],
    "instructions": ["Detailed step 1", "Detailed step 2", "Detailed step 3"],
    "prepTime": "15 min",
    "cookTime": "30 min",
    "servings": "4"
  }
]

Make the recipes creative, varied, and practical. Include specific measurements in ingredients.`
            }
          ],
          temperature: 0.8,
          max_tokens: 2000
        })
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error?.message || 'Failed to generate recipes');
      }

      const data = await response.json();
      const content = data.choices[0].message.content;
      
      let cleanContent = content.trim();
      cleanContent = cleanContent.replace(/```json\n?/g, '').replace(/```\n?/g, '');
      
      const jsonMatch = cleanContent.match(/\[[\s\S]*\]/);
      if (jsonMatch) {
        const parsedRecipes = JSON.parse(jsonMatch[0]);
        if (Array.isArray(parsedRecipes) && parsedRecipes.length > 0) {
          setRecipes(parsedRecipes);
        } else {
          throw new Error('No recipes generated');
        }
      } else {
        throw new Error('Invalid response format');
      }
    } catch (err) {
      setError(err.message || 'Failed to generate recipes. Please try again.');
      console.error('Error:', err);
    } finally {
      setLoading(false);
    }
  };

  const generateGroceryList = async () => {
    if (recipes.length === 0) {
      setError('Generate recipes first to create a grocery list');
      return;
    }

    if (!API_KEY) {
      setError('API key not found. Please check your .env file.');
      return;
    }

    setLoading(true);
    setError('');

    try {
      const allIngredients = recipes.flatMap(r => r.ingredients);
      
      const response = await fetch('https://api.openai.com/v1/chat/completions', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${API_KEY}`
        },
        body: JSON.stringify({
          model: 'gpt-3.5-turbo',
          messages: [
            {
              role: 'system',
              content: 'You are a grocery list assistant. Consolidate ingredients and return a clean, organized grocery list in JSON format with categories.'
            },
            {
              role: 'user',
              content: `Create a consolidated grocery shopping list from these recipe ingredients: ${allIngredients.join(', ')}. 

Combine duplicate items and organize by store category. Return ONLY valid JSON (no markdown, no backticks):
{
  "categories": [
    {
      "name": "Produce",
      "items": ["2 lbs tomatoes", "1 onion"]
    },
    {
      "name": "Meat & Seafood",
      "items": ["1 lb chicken breast"]
    }
  ]
}

Use categories like: Produce, Meat & Seafood, Dairy & Eggs, Pantry Staples, Spices & Seasonings, Bakery, Frozen, Other.`
            }
          ],
          temperature: 0.5,
          max_tokens: 1500
        })
      });

      if (!response.ok) {
        throw new Error('Failed to generate grocery list');
      }

      const data = await response.json();
      const content = data.choices[0].message.content;
      
      let cleanContent = content.trim();
      cleanContent = cleanContent.replace(/```json\n?/g, '').replace(/```\n?/g, '');
      
      const jsonMatch = cleanContent.match(/\{[\s\S]*\}/);
      
      if (jsonMatch) {
        const parsed = JSON.parse(jsonMatch[0]);
        setGroceryList(parsed.categories || []);
        setShowGroceryList(true);
      } else {
        throw new Error('Invalid grocery list format');
      }
    } catch (err) {
      setError('Failed to generate grocery list. Please try again.');
      console.error('Error:', err);
    } finally {
      setLoading(false);
    }
  };

  const generateSingleRecipeGroceryList = async (recipe) => {
    if (!API_KEY) {
      setError('API key not found. Please check your .env file.');
      return;
    }

    setLoadingSingleGrocery(true);
    setError('');

    try {
      const response = await fetch('https://api.openai.com/v1/chat/completions', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${API_KEY}`
        },
        body: JSON.stringify({
          model: 'gpt-3.5-turbo',
          messages: [
            {
              role: 'system',
              content: 'You are a grocery list assistant. Organize ingredients by store category in JSON format.'
            },
            {
              role: 'user',
              content: `Create a grocery shopping list from these ingredients: ${recipe.ingredients.join(', ')}. 

Organize by store category. Return ONLY valid JSON (no markdown, no backticks):
{
  "categories": [
    {
      "name": "Produce",
      "items": ["2 lbs tomatoes", "1 onion"]
    }
  ]
}

Use categories like: Produce, Meat & Seafood, Dairy & Eggs, Pantry Staples, Spices & Seasonings, Bakery, Frozen, Other.`
            }
          ],
          temperature: 0.5,
          max_tokens: 1000
        })
      });

      if (!response.ok) {
        throw new Error('Failed to generate grocery list');
      }

      const data = await response.json();
      const content = data.choices[0].message.content;
      
      let cleanContent = content.trim();
      cleanContent = cleanContent.replace(/```json\n?/g, '').replace(/```\n?/g, '');
      
      const jsonMatch = cleanContent.match(/\{[\s\S]*\}/);
      
      if (jsonMatch) {
        const parsed = JSON.parse(jsonMatch[0]);
        setSingleRecipeGroceryList(parsed.categories || []);
        setShowSingleGroceryList(true);
      } else {
        throw new Error('Invalid grocery list format');
      }
    } catch (err) {
      setError('Failed to generate grocery list for this recipe.');
      console.error('Error:', err);
    } finally {
      setLoadingSingleGrocery(false);
    }
  };

  const getFilterLabel = () => {
    if (dietaryFilters.length === 0) return '';
    
    const labels = [];
    if (dietaryFilters.includes('low-calorie')) labels.push('Low Calorie');
    if (dietaryFilters.includes('high-protein')) labels.push('High Protein');
    if (dietaryFilters.includes('gluten-free')) labels.push('Gluten-Free');
    if (dietaryFilters.includes('dairy-free')) labels.push('Dairy-Free');
    
    return ` (${labels.join(' + ')})`;
  };

  // If a recipe is selected, show the detailed view
  if (selectedRecipe) {
    return (
      <div className={`app-container ${darkMode ? 'dark-mode' : ''}`}>
        <div className="content-wrapper">
          {/* Back Button */}
          <button 
            onClick={() => {
              setSelectedRecipe(null);
              setShowSingleGroceryList(false);
              setSingleRecipeGroceryList([]);
            }}
            className="back-button"
          >
            <ArrowLeft size={20} />
            <span>Back to Recipes</span>
          </button>

          {/* Recipe Detail Card */}
          <div className="recipe-detail-card">
            <div className="recipe-detail-header">
              <h1 className="recipe-detail-title">{selectedRecipe.name}</h1>
              <p className="recipe-detail-description">{selectedRecipe.description}</p>
              
              <div className="recipe-detail-meta">
                <span>⏱️ Prep: {selectedRecipe.prepTime}</span>
                <span>🔥 Cook: {selectedRecipe.cookTime}</span>
                <span>🍽️ Servings: {selectedRecipe.servings}</span>
              </div>
            </div>

            <div className="recipe-detail-body">
              {/* Ingredients Section */}
              <div className="recipe-detail-section">
                <h2 className="recipe-detail-subtitle">Ingredients</h2>
                <ul className="recipe-detail-list">
                  {selectedRecipe.ingredients.map((ing, idx) => (
                    <li key={idx} className="recipe-detail-list-item">
                      <span className="bullet-point">•</span>
                      <span>{ing}</span>
                    </li>
                  ))}
                </ul>
              </div>

              {/* Instructions Section */}
              <div className="recipe-detail-section">
                <h2 className="recipe-detail-subtitle">Instructions</h2>
                <ol className="recipe-detail-instructions">
                  {selectedRecipe.instructions.map((step, idx) => (
                    <li key={idx} className="recipe-detail-instruction-item">
                      <span className="step-number">{idx + 1}.</span>
                      <span>{step}</span>
                    </li>
                  ))}
                </ol>
              </div>

              {/* Generate Grocery List Button */}
              <button
                onClick={() => generateSingleRecipeGroceryList(selectedRecipe)}
                disabled={loadingSingleGrocery}
                className="single-grocery-button"
              >
                {loadingSingleGrocery ? (
                  <>
                    <Loader2 size={20} className="spinner" />
                    <span>Generating...</span>
                  </>
                ) : (
                  <>
                    <ShoppingCart size={20} />
                    <span>Generate Grocery List</span>
                  </>
                )}
              </button>
            </div>
          </div>

          {/* Single Recipe Grocery List */}
          {showSingleGroceryList && (
            <div className="grocery-list-section">
              <h2 className="grocery-list-title">🛒 Shopping List for {selectedRecipe.name}</h2>
              <div className="grocery-categories">
                {singleRecipeGroceryList.map((category, idx) => (
                  <div key={idx} className="grocery-category-inline">
                    <h3 className="category-title-inline">{category.name}</h3>
                    <ul className="category-items-inline">
                      {category.items.map((item, itemIdx) => (
                        <li key={itemIdx} className="grocery-item-inline">
                          <span className="bullet"></span>
                          <span>{item}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    );
  }

  // Main Recipe Generator View
  return (
    <div className={`app-container ${darkMode ? 'dark-mode' : ''}`}>
      <div className="content-wrapper">
        {/* Header */}
        <div className="header">
          <div className="title-section">
            <ChefHat className="chef-icon" />
            <h1 className="main-title">AI Recipe Generator</h1>
          </div>
          <p className="subtitle">Enter your ingredients and let AI create delicious recipes for you!</p>
          
          <button
            onClick={() => setDarkMode(!darkMode)}
            className="dark-mode-toggle"
            aria-label="Toggle dark mode"
          >
            {darkMode ? <Sun size={24} /> : <Moon size={24} />}
          </button>
        </div>

        {/* Input Section */}
        <div className="input-section">
          <h2 className="section-title">Your Ingredients</h2>
          
          <div className="input-row">
            <input
              type="text"
              value={currentIngredient}
              onChange={(e) => setCurrentIngredient(e.target.value)}
              onKeyPress={(e) => e.key === 'Enter' && addIngredient()}
              placeholder="Add an ingredient (e.g., chicken, rice, garlic)..."
              className="ingredient-input"
            />
            <button onClick={addIngredient} className="add-button">
              <Plus size={20} />
              <span>Add</span>
            </button>
          </div>

          <div className="ingredients-list">
            {ingredients.map((ingredient, index) => (
              <span key={index} className="ingredient-tag">
                {ingredient}
                <button onClick={() => removeIngredient(ingredient)} className="remove-button">
                  <X size={16} />
                </button>
              </span>
            ))}
          </div>

          {/* Dietary Filter Buttons */}
          <div className="dietary-filters">
            <h3 className="filter-title">Dietary Preferences (select any combination):</h3>
            <div className="filter-buttons">
              <button
                onClick={() => toggleDietaryFilter('low-calorie')}
                className={`filter-button ${dietaryFilters.includes('low-calorie') ? 'active low-cal' : ''}`}
              >
                <Salad size={18} />
                <span>Low Calorie</span>
              </button>
              <button
                onClick={() => toggleDietaryFilter('high-protein')}
                className={`filter-button ${dietaryFilters.includes('high-protein') ? 'active high-protein' : ''}`}
              >
                <Drumstick size={18} />
                <span>High Protein</span>
              </button>
              <button
                onClick={() => toggleDietaryFilter('gluten-free')}
                className={`filter-button ${dietaryFilters.includes('gluten-free') ? 'active gluten-free' : ''}`}
              >
                <Wheat size={18} />
                <span>Gluten-Free</span>
              </button>
              <button
                onClick={() => toggleDietaryFilter('dairy-free')}
                className={`filter-button ${dietaryFilters.includes('dairy-free') ? 'active dairy-free' : ''}`}
              >
                <Milk size={18} />
                <span>Dairy-Free</span>
              </button>
            </div>
            {dietaryFilters.length > 0 && (
              <div className="selected-filters">
                <span className="selected-text">Selected: {dietaryFilters.map(f => {
                  if (f === 'low-calorie') return 'Low Calorie';
                  if (f === 'high-protein') return 'High Protein';
                  if (f === 'gluten-free') return 'Gluten-Free';
                  if (f === 'dairy-free') return 'Dairy-Free';
                  return f;
                }).join(', ')}</span>
                <button onClick={() => setDietaryFilters([])} className="clear-filters">
                  Clear All
                </button>
              </div>
            )}
          </div>

          <div className="action-buttons">
            <button
              onClick={generateRecipes}
              disabled={loading || ingredients.length === 0}
              className="generate-button"
            >
              {loading ? (
                <>
                  <Loader2 size={20} className="spinner" />
                  <span>Generating Magic...</span>
                </>
              ) : (
                <>
                  <Sparkles size={20} />
                  <span>Generate Recipes</span>
                </>
              )}
            </button>
            
            {recipes.length > 0 && (
              <button
                onClick={generateGroceryList}
                disabled={loading}
                className="grocery-button"
              >
                <ShoppingCart size={20} />
                <span>All Recipes Grocery List</span>
              </button>
            )}
          </div>

          {error && (
            <div className="error-message">
              {error}
            </div>
          )}
        </div>

        {/* Grocery List Modal */}
        {showGroceryList && (
          <div className="modal-overlay">
            <div className="modal-content">
              <div className="modal-header">
                <h2 className="modal-title">🛒 Shopping List (All Recipes)</h2>
                <button
                  onClick={() => setShowGroceryList(false)}
                  className="close-button"
                >
                  <X size={24} />
                </button>
              </div>
              
              {groceryList.map((category, idx) => (
                <div key={idx} className="grocery-category">
                  <h3 className="category-title">{category.name}</h3>
                  <ul className="category-items">
                    {category.items.map((item, itemIdx) => (
                      <li key={itemIdx} className="grocery-item">
                        <span className="bullet"></span>
                        <span>{item}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Recipe Cards */}
        {recipes.length > 0 && (
          <div className="recipes-header">
            <h2 className="recipes-title">
              Your AI-Generated Recipes ✨{getFilterLabel()}
            </h2>
            <p className="recipes-subtitle">Click on any recipe to view full details</p>
          </div>
        )}
        
        <div className="recipes-grid">
          {recipes.map((recipe, index) => (
            <div 
              key={index} 
              className="recipe-card clickable"
              onClick={() => setSelectedRecipe(recipe)}
            >
              <div className="recipe-header">
                <h3 className="recipe-name">{recipe.name}</h3>
                <p className="recipe-description">{recipe.description}</p>
              </div>
              
              <div className="recipe-body">
                <div className="recipe-meta">
                  <span>⏱️ {recipe.prepTime}</span>
                  <span>🔥 {recipe.cookTime}</span>
                  <span>🍽️ {recipe.servings}</span>
                </div>

                <div className="recipe-section">
                  <h4 className="recipe-subtitle">Ingredients:</h4>
                  <ul className="recipe-list">
                    {recipe.ingredients.slice(0, 3).map((ing, idx) => (
                      <li key={idx} className="recipe-list-item">
                        <span className="bullet-point">•</span>
                        <span>{ing}</span>
                      </li>
                    ))}
                    {recipe.ingredients.length > 3 && (
                      <li className="more-items">+ {recipe.ingredients.length - 3} more...</li>
                    )}
                  </ul>
                </div>

                <div className="click-to-view">
                  <span>👆 Click to view full recipe</span>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}