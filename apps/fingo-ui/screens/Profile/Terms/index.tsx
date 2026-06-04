import React from 'react';

import { ProfileInfoDocumentScreen } from '../ProfileInfoDocumentScreen';
import { TERMS_DOCUMENT } from '../profileInfoDocumentContent';

export default function TermsScreen() {
  return <ProfileInfoDocumentScreen config={TERMS_DOCUMENT} />;
}
