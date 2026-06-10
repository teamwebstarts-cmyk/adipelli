import React from 'react';

import { ProfileInfoDocumentScreen } from '../Profile/ProfileInfoDocumentScreen';
import { PRIVACY_DOCUMENT } from '../Profile/profileInfoDocumentContent';

const PrivacyPolicyScreen = () => {
  return <ProfileInfoDocumentScreen config={PRIVACY_DOCUMENT} />;
};

export default PrivacyPolicyScreen;
