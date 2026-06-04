import React from 'react';

import { ProfileInfoDocumentScreen } from '../ProfileInfoDocumentScreen';
import { PRIVACY_DOCUMENT } from '../profileInfoDocumentContent';

export default function PrivacyScreen() {
  return <ProfileInfoDocumentScreen config={PRIVACY_DOCUMENT} />;
}
