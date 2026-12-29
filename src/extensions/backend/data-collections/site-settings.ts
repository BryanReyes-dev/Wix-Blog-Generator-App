export const collectionIdSuffix = 'SiteSettings';

export default {
  idSuffix: collectionIdSuffix,
  displayName: 'AI Blog Generator Site Settings',
  fields: [
    { type: 'TEXT' as const, displayName: 'Settings name', key: 'settingsName' },
    { type: 'TEXT' as const, displayName: 'Site context', key: 'siteContext' },
  ],
  displayField: 'settingsName',
  dataPermissions: {
    itemInsert: 'PRIVILEGED',
    itemRead: 'PRIVILEGED',
    itemRemove: 'PRIVILEGED',
    itemUpdate: 'PRIVILEGED',
  } as const,
  indexes: [],
  initialData: [],
};
