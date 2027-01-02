// Team colors + abbreviations for all 30 parks. Keys match park_id in the sheet.
// Team, park and city names still come from the sheet.
export const PARK_META = {
  diamondbacks: { abbr: 'ARI', c1: '#A71930', accent: '#E3D4AD', ink: '#0B0F17' },
  athletics: { abbr: 'ATH', c1: '#003831', accent: '#EFB21E', ink: '#0B0F17' },
  braves: { abbr: 'ATL', c1: '#13274F', accent: '#CE1141', ink: '#FFFFFF' },
  orioles: { abbr: 'BAL', c1: '#000000', accent: '#DF4601', ink: '#0B0F17' },
  redsox: { abbr: 'BOS', c1: '#BD3039', accent: '#FFFFFF', ink: '#0B0F17' },
  cubs: { abbr: 'CHC', c1: '#0E3386', accent: '#CC3433', ink: '#FFFFFF' },
  whitesox: { abbr: 'CWS', c1: '#27251F', accent: '#C4CED4', ink: '#0B0F17' },
  reds: { abbr: 'CIN', c1: '#C6011F', accent: '#FFFFFF', ink: '#0B0F17' },
  guardians: { abbr: 'CLE', c1: '#00385D', accent: '#E50022', ink: '#FFFFFF' },
  rockies: { abbr: 'COL', c1: '#33006F', accent: '#C4CED4', ink: '#0B0F17' },
  tigers: { abbr: 'DET', c1: '#0C2340', accent: '#FA4616', ink: '#0B0F17' },
  astros: { abbr: 'HOU', c1: '#002D62', accent: '#EB6E1F', ink: '#0B0F17' },
  royals: { abbr: 'KC', c1: '#004687', accent: '#BD9B60', ink: '#0B0F17' },
  angels: { abbr: 'LAA', c1: '#BA0021', accent: '#C4CED4', ink: '#0B0F17' },
  dodgers: { abbr: 'LAD', c1: '#005A9C', accent: '#FFFFFF', ink: '#0B0F17' },
  marlins: { abbr: 'MIA', c1: '#000000', accent: '#00A3E0', ink: '#0B0F17' },
  brewers: { abbr: 'MIL', c1: '#12284B', accent: '#FFC52F', ink: '#0B0F17' },
  twins: { abbr: 'MIN', c1: '#002B5C', accent: '#D31145', ink: '#FFFFFF' },
  mets: { abbr: 'NYM', c1: '#002D72', accent: '#FF5910', ink: '#0B0F17' },
  yankees: { abbr: 'NYY', c1: '#0C2340', accent: '#C4CED3', ink: '#0B0F17' },
  phillies: { abbr: 'PHI', c1: '#E81828', accent: '#002D72', ink: '#FFFFFF' },
  pirates: { abbr: 'PIT', c1: '#27251F', accent: '#FDB827', ink: '#0B0F17' },
  padres: { abbr: 'SD', c1: '#2F241D', accent: '#FFC425', ink: '#0B0F17' },
  giants: { abbr: 'SF', c1: '#27251F', accent: '#FD5A1E', ink: '#0B0F17' },
  mariners: { abbr: 'SEA', c1: '#0C2C56', accent: '#005C5C', ink: '#FFFFFF' },
  cardinals: { abbr: 'STL', c1: '#C41E3A', accent: '#FEDB00', ink: '#0B0F17' },
  rays: { abbr: 'TB', c1: '#092C5C', accent: '#8FBCE6', ink: '#0B0F17' },
  rangers: { abbr: 'TEX', c1: '#003278', accent: '#C0111F', ink: '#FFFFFF' },
  bluejays: { abbr: 'TOR', c1: '#134A8E', accent: '#FFFFFF', ink: '#0B0F17' },
  nationals: { abbr: 'WSH', c1: '#AB0003', accent: '#FFFFFF', ink: '#0B0F17' },
}

// Display-name fixes to apply until the sheet itself is updated.
export const PARK_NAME_OVERRIDES = {
  tigers: 'Fifth Third Park',
}
