export function SkipNavigation() {
  return (
    <div className="sr-only focus-within:not-sr-only">
      <div className="fixed top-0 left-0 z-50 p-4 bg-background border border-border rounded-md shadow-lg">
        <div className="space-x-2">
          <a
            href="#main-content"
            className="skip-link inline-flex items-center justify-center rounded-md text-sm font-medium ring-offset-background transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-50 border border-input bg-background hover:bg-accent hover:text-accent-foreground h-9 px-3 focus:relative focus:z-10"
            onClick={(e) => {
              e.preventDefault();
              const main = document.getElementById('main-content');
              if (main) {
                main.focus();
                main.scrollIntoView({ behavior: 'smooth' });
              }
            }}
          >
            Skip to main content
          </a>
          <a
            href="#navigation"
            className="skip-link inline-flex items-center justify-center rounded-md text-sm font-medium ring-offset-background transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-50 border border-input bg-background hover:bg-accent hover:text-accent-foreground h-9 px-3 focus:relative focus:z-10"
            onClick={(e) => {
              e.preventDefault();
              const nav = document.getElementById('navigation');
              if (nav) {
                nav.focus();
                nav.scrollIntoView({ behavior: 'smooth' });
              }
            }}
          >
            Skip to navigation
          </a>
        </div>
      </div>
    </div>
  );
}