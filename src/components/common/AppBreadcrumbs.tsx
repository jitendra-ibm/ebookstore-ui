import Breadcrumbs from '@mui/material/Breadcrumbs';
import Link from '@mui/material/Link';
import Typography from '@mui/material/Typography';
import { Link as RouterLink } from 'react-router';

export interface BreadcrumbItem {
  label: string;
  /** Omit for the current page (always the last item). */
  to?: string;
}

export function AppBreadcrumbs({ items }: { items: BreadcrumbItem[] }) {
  const last = items.length - 1;

  return (
    <Breadcrumbs aria-label="Breadcrumb" sx={{ mb: 2 }}>
      {items.map((item, index) =>
        item.to && index < last ? (
          <Link key={item.label} component={RouterLink} to={item.to} underline="hover" color="inherit">
            {item.label}
          </Link>
        ) : (
          <Typography key={item.label} color="text.primary" aria-current={index === last ? 'page' : undefined}>
            {item.label}
          </Typography>
        ),
      )}
    </Breadcrumbs>
  );
}
