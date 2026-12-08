/**
 * SharePoint Sales Docs path convention for PROJECT MASTER FOLDER.
 * Live Graph uses driveId + shortcut — client shows path + open instructions (no secrets).
 */
export const SALES_DOCS_SITE = 'https://featuredflooring.sharepoint.com/sites/SalesDocs'

export function projectFolderPath(year: number, folderName: string) {
  return `_ Bidsheets / PROJECT MASTER FOLDER / Project Folder ${year} / ${folderName}`
}

export function projectFolderDisplayUrl(year: number, folderName: string) {
  // Path-only deep link stub for display; real Graph open uses OneDrive shortcut server-side.
  const path = encodeURIComponent(projectFolderPath(year, folderName))
  return `${SALES_DOCS_SITE}/Shared%20Documents/Forms/AllItems.aspx?id=${path}`
}

export function projectFolderOpenInstructions(year: number, folderName: string) {
  return [
    'Open OneDrive → Sales Docs - Documents (or SharePoint SalesDocs).',
    `Go to: ${projectFolderPath(year, folderName)}`,
    'Look for drawings, Worksheet.xlsm, proposal / SIGNED PDF, and NEW JOB REQUEST.',
  ]
}
