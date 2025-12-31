import { useState, useEffect, useRef, useMemo, useCallback } from "react";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { ScrollArea } from "@/components/ui/scroll-area";
import { 
  Search, X, TrendingUp, Package, Tag, Building2, 
  ArrowRight, Sparkles, History 
} from "lucide-react";
import type { AffiliateProduct } from "@shared/schema";

interface SearchAutocompleteProps {
  products: AffiliateProduct[];
  value: string;
  onChange: (value: string) => void;
  onProductSelect?: (product: AffiliateProduct) => void;
  placeholder?: string;
  className?: string;
}

interface Suggestion {
  type: 'product' | 'brand' | 'category' | 'recent' | 'trending';
  value: string;
  label: string;
  product?: AffiliateProduct;
  count?: number;
}

const RECENT_SEARCHES_KEY = 'consume-mate-recent-searches';
const MAX_RECENT_SEARCHES = 5;

function getRecentSearches(): string[] {
  try {
    const stored = localStorage.getItem(RECENT_SEARCHES_KEY);
    return stored ? JSON.parse(stored) : [];
  } catch {
    return [];
  }
}

function saveRecentSearch(query: string) {
  try {
    const recent = getRecentSearches().filter(s => s.toLowerCase() !== query.toLowerCase());
    recent.unshift(query);
    localStorage.setItem(RECENT_SEARCHES_KEY, JSON.stringify(recent.slice(0, MAX_RECENT_SEARCHES)));
  } catch {
    // Ignore storage errors
  }
}

function clearRecentSearches() {
  try {
    localStorage.removeItem(RECENT_SEARCHES_KEY);
  } catch {
    // Ignore storage errors
  }
}

export function SearchAutocomplete({
  products,
  value,
  onChange,
  onProductSelect,
  placeholder = "Search products, brands, or categories...",
  className = "",
}: SearchAutocompleteProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [selectedIndex, setSelectedIndex] = useState(-1);
  const [recentSearches, setRecentSearches] = useState<string[]>([]);
  const inputRef = useRef<HTMLInputElement>(null);
  const dropdownRef = useRef<HTMLDivElement>(null);
  const itemRefs = useRef<(HTMLDivElement | null)[]>([]);

  // Load recent searches on mount
  useEffect(() => {
    setRecentSearches(getRecentSearches());
  }, []);

  // Generate suggestions based on current input
  const suggestions = useMemo(() => {
    const results: Suggestion[] = [];
    const query = value.toLowerCase().trim();

    // If no query, show recent searches and trending
    if (!query) {
      // Recent searches
      recentSearches.forEach(search => {
        results.push({
          type: 'recent',
          value: search,
          label: search,
        });
      });

      // Trending categories (most products)
      const categoryCounts = new Map<string, number>();
      products.forEach(p => {
        if (p.category) {
          categoryCounts.set(p.category, (categoryCounts.get(p.category) || 0) + 1);
        }
      });
      
      const topCategories = Array.from(categoryCounts.entries())
        .sort((a, b) => b[1] - a[1])
        .slice(0, 3);

      topCategories.forEach(([category, count]) => {
        results.push({
          type: 'trending',
          value: category,
          label: category,
          count,
        });
      });

      return results;
    }

    // Matching products (limit to top 5)
    const matchingProducts = products
      .filter(p => 
        p.name.toLowerCase().includes(query) ||
        p.brand?.toLowerCase().includes(query) ||
        p.category?.toLowerCase().includes(query)
      )
      .slice(0, 5);

    matchingProducts.forEach(product => {
      results.push({
        type: 'product',
        value: product.name,
        label: product.name,
        product,
      });
    });

    // Matching brands (unique, limit to 3)
    const matchingBrands = new Map<string, number>();
    products.forEach(p => {
      if (p.brand && p.brand.toLowerCase().includes(query)) {
        matchingBrands.set(p.brand, (matchingBrands.get(p.brand) || 0) + 1);
      }
    });

    Array.from(matchingBrands.entries())
      .sort((a, b) => b[1] - a[1])
      .slice(0, 3)
      .forEach(([brand, count]) => {
        // Don't add if already shown as a product
        if (!results.some(r => r.type === 'product' && r.product?.brand === brand)) {
          results.push({
            type: 'brand',
            value: brand,
            label: brand,
            count,
          });
        }
      });

    // Matching categories (unique, limit to 3)
    const matchingCategories = new Map<string, number>();
    products.forEach(p => {
      if (p.category && p.category.toLowerCase().includes(query)) {
        matchingCategories.set(p.category, (matchingCategories.get(p.category) || 0) + 1);
      }
    });

    Array.from(matchingCategories.entries())
      .sort((a, b) => b[1] - a[1])
      .slice(0, 3)
      .forEach(([category, count]) => {
        results.push({
          type: 'category',
          value: category,
          label: category,
          count,
        });
      });

    return results;
  }, [value, products, recentSearches]);

  // Reset selected index when suggestions change
  useEffect(() => {
    setSelectedIndex(-1);
  }, [suggestions]);

  // Scroll selected item into view
  useEffect(() => {
    if (selectedIndex >= 0 && itemRefs.current[selectedIndex]) {
      itemRefs.current[selectedIndex]?.scrollIntoView({
        block: 'nearest',
        behavior: 'smooth',
      });
    }
  }, [selectedIndex]);

  // Close dropdown when clicking outside
  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (
        dropdownRef.current && 
        !dropdownRef.current.contains(e.target as Node) &&
        inputRef.current &&
        !inputRef.current.contains(e.target as Node)
      ) {
        setIsOpen(false);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleSelect = useCallback((suggestion: Suggestion) => {
    if (suggestion.type === 'product' && suggestion.product && onProductSelect) {
      onProductSelect(suggestion.product);
      saveRecentSearch(suggestion.value);
      setRecentSearches(getRecentSearches());
    } else {
      onChange(suggestion.value);
      saveRecentSearch(suggestion.value);
      setRecentSearches(getRecentSearches());
    }
    setIsOpen(false);
    inputRef.current?.blur();
  }, [onChange, onProductSelect]);

  const handleKeyDown = useCallback((e: React.KeyboardEvent) => {
    if (!isOpen) {
      if (e.key === 'ArrowDown' || e.key === 'Enter') {
        setIsOpen(true);
      }
      return;
    }

    switch (e.key) {
      case 'ArrowDown':
        e.preventDefault();
        setSelectedIndex(prev => 
          prev < suggestions.length - 1 ? prev + 1 : 0
        );
        break;
      case 'ArrowUp':
        e.preventDefault();
        setSelectedIndex(prev => 
          prev > 0 ? prev - 1 : suggestions.length - 1
        );
        break;
      case 'Enter':
        e.preventDefault();
        if (selectedIndex >= 0 && suggestions[selectedIndex]) {
          handleSelect(suggestions[selectedIndex]);
        } else if (value.trim()) {
          saveRecentSearch(value.trim());
          setRecentSearches(getRecentSearches());
          setIsOpen(false);
        }
        break;
      case 'Escape':
        e.preventDefault();
        setIsOpen(false);
        inputRef.current?.blur();
        break;
      case 'Tab':
        setIsOpen(false);
        break;
    }
  }, [isOpen, selectedIndex, suggestions, value, handleSelect]);

  const handleClearRecent = useCallback((e: React.MouseEvent) => {
    e.stopPropagation();
    clearRecentSearches();
    setRecentSearches([]);
  }, []);

  const getIcon = (type: Suggestion['type']) => {
    switch (type) {
      case 'product': return <Package className="w-4 h-4 text-primary" />;
      case 'brand': return <Building2 className="w-4 h-4 text-blue-500" />;
      case 'category': return <Tag className="w-4 h-4 text-green-500" />;
      case 'recent': return <History className="w-4 h-4 text-muted-foreground" />;
      case 'trending': return <TrendingUp className="w-4 h-4 text-orange-500" />;
    }
  };

  const getTypeLabel = (type: Suggestion['type']) => {
    switch (type) {
      case 'product': return 'Product';
      case 'brand': return 'Brand';
      case 'category': return 'Category';
      case 'recent': return 'Recent';
      case 'trending': return 'Popular';
    }
  };

  // Group suggestions by type for display
  const groupedSuggestions = useMemo(() => {
    const groups: { type: string; items: Suggestion[] }[] = [];
    
    const recentItems = suggestions.filter(s => s.type === 'recent');
    const trendingItems = suggestions.filter(s => s.type === 'trending');
    const productItems = suggestions.filter(s => s.type === 'product');
    const brandItems = suggestions.filter(s => s.type === 'brand');
    const categoryItems = suggestions.filter(s => s.type === 'category');

    if (recentItems.length > 0) groups.push({ type: 'Recent Searches', items: recentItems });
    if (trendingItems.length > 0) groups.push({ type: 'Popular Categories', items: trendingItems });
    if (productItems.length > 0) groups.push({ type: 'Products', items: productItems });
    if (brandItems.length > 0) groups.push({ type: 'Brands', items: brandItems });
    if (categoryItems.length > 0) groups.push({ type: 'Categories', items: categoryItems });

    return groups;
  }, [suggestions]);

  // Calculate flat index for keyboard navigation
  const getFlatIndex = (groupIndex: number, itemIndex: number) => {
    let flatIndex = 0;
    for (let g = 0; g < groupIndex; g++) {
      flatIndex += groupedSuggestions[g].items.length;
    }
    return flatIndex + itemIndex;
  };

  return (
    <div className={`relative ${className}`}>
      <div className="relative">
        <Search className="absolute left-4 top-1/2 transform -translate-y-1/2 w-5 h-5 text-muted-foreground pointer-events-none" />
        <Input
          ref={inputRef}
          placeholder={placeholder}
          value={value}
          onChange={(e) => {
            onChange(e.target.value);
            setIsOpen(true);
          }}
          onFocus={() => setIsOpen(true)}
          onKeyDown={handleKeyDown}
          className="pl-12 pr-10 h-12 text-base rounded-full border-2 border-primary/20 focus:border-primary shadow-sm"
          data-testid="input-search-main"
          autoComplete="off"
          role="combobox"
          aria-expanded={isOpen}
          aria-haspopup="listbox"
          aria-autocomplete="list"
        />
        {value && (
          <button
            type="button"
            className="absolute right-3 top-1/2 transform -translate-y-1/2 p-1.5 rounded-full hover:bg-muted transition-colors"
            onClick={() => {
              onChange("");
              inputRef.current?.focus();
            }}
            data-testid="button-clear-search"
          >
            <X className="w-4 h-4 text-muted-foreground" />
          </button>
        )}
      </div>

      {/* Dropdown */}
      {isOpen && suggestions.length > 0 && (
        <div
          ref={dropdownRef}
          className="absolute top-full left-0 right-0 mt-2 bg-card border rounded-xl shadow-lg z-50 overflow-hidden"
          role="listbox"
        >
          <ScrollArea className="max-h-[400px]">
            <div className="p-2">
              {groupedSuggestions.map((group, groupIndex) => (
                <div key={group.type} className={groupIndex > 0 ? "mt-3" : ""}>
                  <div className="flex items-center justify-between px-3 py-1.5">
                    <span className="text-xs font-medium text-muted-foreground uppercase tracking-wide">
                      {group.type}
                    </span>
                    {group.type === 'Recent Searches' && (
                      <button
                        type="button"
                        onClick={handleClearRecent}
                        className="text-xs text-muted-foreground hover:text-destructive transition-colors"
                        data-testid="button-clear-recent"
                      >
                        Clear
                      </button>
                    )}
                  </div>
                  
                  {group.items.map((suggestion, itemIndex) => {
                    const flatIndex = getFlatIndex(groupIndex, itemIndex);
                    const isSelected = flatIndex === selectedIndex;
                    
                    return (
                      <div
                        key={`${suggestion.type}-${suggestion.value}-${itemIndex}`}
                        ref={(el) => { itemRefs.current[flatIndex] = el; }}
                        role="option"
                        aria-selected={isSelected}
                        className={`
                          flex items-center gap-3 px-3 py-2.5 rounded-lg cursor-pointer transition-colors
                          ${isSelected ? 'bg-primary/10' : 'hover:bg-muted'}
                        `}
                        onClick={() => handleSelect(suggestion)}
                        data-testid={`suggestion-${suggestion.type}-${itemIndex}`}
                      >
                        {/* Product image or icon */}
                        {suggestion.type === 'product' && suggestion.product?.imageUrl ? (
                          <div className="w-10 h-10 rounded-lg bg-muted overflow-hidden flex-shrink-0">
                            <img 
                              src={suggestion.product.imageUrl} 
                              alt=""
                              className="w-full h-full object-contain"
                            />
                          </div>
                        ) : (
                          <div className="w-8 h-8 rounded-lg bg-muted flex items-center justify-center flex-shrink-0">
                            {getIcon(suggestion.type)}
                          </div>
                        )}

                        {/* Content */}
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-2">
                            <span className="font-medium truncate">
                              {suggestion.label}
                            </span>
                            {suggestion.type !== 'product' && suggestion.type !== 'recent' && suggestion.count && (
                              <Badge variant="secondary" className="text-xs">
                                {suggestion.count} items
                              </Badge>
                            )}
                          </div>
                          {suggestion.type === 'product' && suggestion.product && (
                            <div className="flex items-center gap-2 text-sm text-muted-foreground">
                              {suggestion.product.brand && (
                                <span>{suggestion.product.brand}</span>
                              )}
                              {suggestion.product.price && (
                                <span className="text-primary font-medium">
                                  ${suggestion.product.price.toFixed(2)}
                                </span>
                              )}
                            </div>
                          )}
                        </div>

                        {/* Type badge */}
                        <Badge 
                          variant="outline" 
                          className="text-xs flex-shrink-0 hidden sm:flex"
                        >
                          {getTypeLabel(suggestion.type)}
                        </Badge>

                        <ArrowRight className="w-4 h-4 text-muted-foreground flex-shrink-0" />
                      </div>
                    );
                  })}
                </div>
              ))}
            </div>
          </ScrollArea>

          {/* Keyboard hint */}
          <div className="border-t px-3 py-2 bg-muted/50 flex items-center justify-between text-xs text-muted-foreground">
            <div className="flex items-center gap-4">
              <span className="flex items-center gap-1">
                <kbd className="px-1.5 py-0.5 rounded bg-muted border text-xs">↑↓</kbd>
                Navigate
              </span>
              <span className="flex items-center gap-1">
                <kbd className="px-1.5 py-0.5 rounded bg-muted border text-xs">Enter</kbd>
                Select
              </span>
              <span className="flex items-center gap-1">
                <kbd className="px-1.5 py-0.5 rounded bg-muted border text-xs">Esc</kbd>
                Close
              </span>
            </div>
            <Sparkles className="w-3 h-3" />
          </div>
        </div>
      )}
    </div>
  );
}
