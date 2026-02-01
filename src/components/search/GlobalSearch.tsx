import { useState, useEffect } from 'react';
import { Search, X } from 'lucide-react';
import { useGlobalSearch } from '@/hooks/useGlobalSearch';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';

export function GlobalSearch() {
  const [isOpen, setIsOpen] = useState(false);
  const { query, setQuery, results, clearSearch } = useGlobalSearch();

  // Raccourci clavier Cmd+K ou Ctrl+K
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key === 'k') {
        e.preventDefault();
        setIsOpen(!isOpen);
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen]);

  const handleClose = () => {
    setIsOpen(false);
    clearSearch();
  };

  return (
    <>
      {/* Bouton recherche dans header */}
      <Button
        variant="outline"
        size="sm"
        className="w-full justify-start text-muted-foreground sm:w-64 lg:w-96"
        onClick={() => setIsOpen(true)}
      >
        <Search className="mr-2 h-4 w-4" />
        <span>Rechercher... (Ctrl+K)</span>
      </Button>

      {/* Modal de recherche */}
      {isOpen && (
        <div className="fixed inset-0 z-50 bg-black/50">
          <div className="flex items-start justify-center pt-20">
            <div className="w-full max-w-2xl rounded-lg border bg-background p-4 shadow-lg">
              {/* Input */}
              <div className="relative">
                <Input
                  placeholder="Rechercher produits, ventes, dépenses..."
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  autoFocus
                  className="pl-10"
                />
                <Search className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
                {query && (
                  <button
                    onClick={() => {
                      setQuery('');
                    }}
                    className="absolute right-3 top-3"
                  >
                    <X className="h-4 w-4" />
                  </button>
                )}
              </div>

              {/* Résultats */}
              <div className="mt-4 max-h-96 overflow-y-auto">
                {results.length === 0 && query ? (
                  <p className="py-8 text-center text-muted-foreground">Aucun résultat trouvé</p>
                ) : results.length === 0 ? (
                  <p className="py-8 text-center text-muted-foreground">
                    Commence à taper pour rechercher...
                  </p>
                ) : (
                  <div className="space-y-2">
                    {results.map((result) => (
                      <button
                        key={`${result.type}-${result.id}`}
                        className="w-full rounded-lg border p-3 text-left transition-colors hover:bg-muted"
                      >
                        <div className="flex items-start justify-between">
                          <div>
                            <p className="font-medium">
                              {result.icon} {result.title}
                            </p>
                            {result.description && (
                              <p className="text-sm text-muted-foreground">{result.description}</p>
                            )}
                          </div>
                          {result.amount && (
                            <p className="text-sm font-semibold">{result.amount.toFixed(2)} €</p>
                          )}
                        </div>
                      </button>
                    ))}
                  </div>
                )}
              </div>

              {/* Footer */}
              <div className="mt-4 flex items-center justify-between border-t pt-4 text-xs text-muted-foreground">
                <span>Appuie sur ESC pour fermer</span>
              </div>
            </div>
          </div>
          <button className="fixed inset-0" onClick={handleClose} />
        </div>
      )}
    </>
  );
}
