import { AccessibleButton } from './accessible-button';

export function SkipNavigation() {
  const skipToMain = () => {
    const mainContent = document.querySelector('main, [role="main"], #main-content') as HTMLElement;
    if (mainContent) {
      mainContent.focus();
      mainContent.scrollIntoView({ behavior: 'smooth' });
    }
  };

  const skipToNavigation = () => {
    const navigation = document.querySelector('nav, [role="navigation"]') as HTMLElement;
    if (navigation) {
      navigation.focus();
      navigation.scrollIntoView({ behavior: 'smooth' });
    }
  };

  return (
    <div className="sr-only focus-within:not-sr-only">
      <div className="fixed top-0 left-0 z-50 p-4 bg-background border border-border rounded-md shadow-lg">
        <div className="space-x-2">
          <AccessibleButton
            variant="outline"
            size="sm"
            onClick={skipToMain}
            ariaLabel="Skip to main content"
            className="focus:relative focus:z-10"
          >
            Skip to main content
          </AccessibleButton>
          <AccessibleButton
            variant="outline"
            size="sm"
            onClick={skipToNavigation}
            ariaLabel="Skip to navigation"
            className="focus:relative focus:z-10"
          >
            Skip to navigation
          </AccessibleButton>
        </div>
      </div>
    </div>
  );
}