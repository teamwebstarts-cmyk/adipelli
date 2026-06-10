import React from 'react';

import { ProfileInfoDocumentScreen } from '../Profile/ProfileInfoDocumentScreen';
import { HELP_CENTER_DOCUMENT } from '../Profile/profileInfoDocumentContent';

const HelpCenterScreen = () => {
  return <ProfileInfoDocumentScreen config={HELP_CENTER_DOCUMENT} />;
};

export default HelpCenterScreen;
