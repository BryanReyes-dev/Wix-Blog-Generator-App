import { extensions } from '@wix/astro/builders';
import workflowAccess from './workflow-access';
import siteSettings from './site-settings';

export default extensions.dataCollections({
  id: 'd7416d3e-61c2-4d88-8ca6-17ec93f9ed53',
  name: 'AI Blog Generator Data',
  collections: [workflowAccess, siteSettings],
});
