import React from 'react';

import { ProfileInfoDocumentScreen } from '../Profile/ProfileInfoDocumentScreen';
import { TERMS_DOCUMENT } from '../Profile/profileInfoDocumentContent';

const TermsAndConditionsScreen = () => {
  return <ProfileInfoDocumentScreen config={TERMS_DOCUMENT} />;
};

export default TermsAndConditionsScreen;
