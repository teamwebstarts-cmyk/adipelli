
import React, { useState } from 'react';
import {
 View,
 Text,
 StyleSheet,
 TouchableOpacity,
 ScrollView,
 StatusBar,
 Dimensions,
} from 'react-native';

const { width: SW, height: SH } = Dimensions.get('window');
const isSmallScreen = SW < 375;
const isLargeScreen = SW >= 414;
const rs = (s: number, m: number, l?: number): number => isSmallScreen ? s : isLargeScreen ? (l ?? m) : m;


const StoreVerificationScreen = () => {
 // Change this to 'pending', 'approved', or 'rejected' to see different states
 const [verificationStatus, setVerificationStatus] = useState('pending');
 const [feedbackMessage, setFeedbackMessage] = useState(
   'Your business license document is unclear. Please upload a high-quality image showing all details clearly.'
 );


 const renderStatusIcon = () => {
   if (verificationStatus === 'pending') {
     return (
       <View style={styles.iconContainer}>
         <View style={styles.pendingIcon}>
           <Text style={styles.iconText}>⏱️</Text>
         </View>
       </View>
     );
   } else if (verificationStatus === 'approved') {
     return (
       <View style={styles.iconContainer}>
         <View style={styles.approvedIcon}>
           <Text style={styles.iconText}>✓</Text>
         </View>
       </View>
     );
   } else {
     return (
       <View style={styles.iconContainer}>
         <View style={styles.rejectedIcon}>
           <Text style={styles.iconText}>✕</Text>
         </View>
       </View>
     );
   }
 };


 const getStatusTitle = () => {
   if (verificationStatus === 'pending') {
     return 'Verification Pending';
   } else if (verificationStatus === 'approved') {
     return 'Store Approved!';
   } else {
     return 'Verification Rejected';
   }
 };


 const getStatusDescription = () => {
   if (verificationStatus === 'pending') {
     return 'Your store verification is currently under review. This process typically takes 24-48 hours. We will notify you once the review is complete.';
   } else if (verificationStatus === 'approved') {
     return 'Congratulations! Your store has been successfully verified. You can now start selling on our platform.';
   } else {
     return 'Unfortunately, your store verification was not approved. Please review the feedback below and resubmit your documents.';
   }
 };


 const handleResubmit = () => {
   console.log('Resubmit documents');
   // Navigate to document upload screen
 };


 const changeStatus = (status: 'pending' | 'approved' | 'rejected') => {
   setVerificationStatus(status);
 };


 return (
   <View style={styles.container}>
     <StatusBar barStyle="dark-content" backgroundColor="#F5F5FF" />
    
     {/* Header */}
     <View style={styles.header}>
       <TouchableOpacity style={styles.backButton}>
         <Text style={styles.backIcon}>←</Text>
       </TouchableOpacity>
       <Text style={styles.headerTitle}>Verification Status</Text>
       <View style={styles.placeholder} />
     </View>


     <ScrollView style={styles.scrollView} showsVerticalScrollIndicator={false}>
       {/* Status Icon */}
       {renderStatusIcon()}


       {/* Status Title */}
       <Text style={styles.statusTitle}>{getStatusTitle()}</Text>


       {/* Status Description */}
       <Text style={styles.statusDescription}>{getStatusDescription()}</Text>


       {/* Feedback Message (Only for Rejected) */}
       {verificationStatus === 'rejected' && (
         <View style={styles.feedbackContainer}>
           <View style={styles.feedbackHeader}>
             <Text style={styles.feedbackIcon}>ℹ️</Text>
             <Text style={styles.feedbackTitle}>Feedback</Text>
           </View>
           <Text style={styles.feedbackMessage}>{feedbackMessage}</Text>
         </View>
       )}


       {/* Status Timeline */}
       <View style={styles.timelineContainer}>
         <View style={styles.timelineItem}>
           <View style={[styles.timelineDot, styles.timelineDotActive]} />
           <View style={styles.timelineContent}>
             <Text style={styles.timelineTitle}>Documents Submitted</Text>
             <Text style={styles.timelineDate}>Nov 14, 2025 - 10:30 AM</Text>
           </View>
         </View>


         <View style={styles.timelineLine} />


         <View style={styles.timelineItem}>
           <View
             style={[
               styles.timelineDot,
               verificationStatus !== 'pending' && styles.timelineDotActive,
             ]}
           />
           <View style={styles.timelineContent}>
             <Text
               style={[
                 styles.timelineTitle,
                 verificationStatus === 'pending' && styles.timelineTitleInactive,
               ]}>
               Under Review
             </Text>
             <Text style={styles.timelineDate}>
               {verificationStatus !== 'pending'
                 ? 'Nov 15, 2025 - 02:15 PM'
                 : 'Pending'}
             </Text>
           </View>
         </View>


         <View style={styles.timelineLine} />


         <View style={styles.timelineItem}>
           <View
             style={[
               styles.timelineDot,
               verificationStatus === 'approved' && styles.timelineDotActive,
             ]}
           />
           <View style={styles.timelineContent}>
             <Text
               style={[
                 styles.timelineTitle,
                 verificationStatus !== 'approved' && styles.timelineTitleInactive,
               ]}>
               {verificationStatus === 'approved' ? 'Approved' : 'Final Decision'}
             </Text>
             <Text style={styles.timelineDate}>
               {verificationStatus === 'approved'
                 ? 'Nov 15, 2025 - 04:30 PM'
                 : 'Pending'}
             </Text>
           </View>
         </View>
       </View>


       {/* Demo Buttons (Remove in production) */}
       <View style={styles.demoContainer}>
         <Text style={styles.demoTitle}>Demo: Switch Status</Text>
         <View style={styles.demoButtons}>
           <TouchableOpacity
             style={[styles.demoButton, styles.demoButtonPending]}
             onPress={() => changeStatus('pending')}>
             <Text style={styles.demoButtonText}>Pending</Text>
           </TouchableOpacity>
           <TouchableOpacity
             style={[styles.demoButton, styles.demoButtonApproved]}
             onPress={() => changeStatus('approved')}>
             <Text style={styles.demoButtonText}>Approved</Text>
           </TouchableOpacity>
           <TouchableOpacity
             style={[styles.demoButton, styles.demoButtonRejected]}
             onPress={() => changeStatus('rejected')}>
             <Text style={styles.demoButtonText}>Rejected</Text>
           </TouchableOpacity>
         </View>
       </View>
     </ScrollView>


     {/* Action Button */}
     {verificationStatus === 'rejected' && (
       <View style={styles.buttonContainer}>
         <TouchableOpacity style={styles.resubmitButton} onPress={handleResubmit}>
           <Text style={styles.resubmitButtonText}>Resubmit Documents</Text>
           <Text style={styles.buttonIcon}>→</Text>
         </TouchableOpacity>
       </View>
     )}


     {verificationStatus === 'approved' && (
       <View style={styles.buttonContainer}>
         <TouchableOpacity style={styles.resubmitButton}>
           <Text style={styles.resubmitButtonText}>Go to Dashboard</Text>
           <Text style={styles.buttonIcon}>→</Text>
         </TouchableOpacity>
       </View>
     )}
   </View>
 );
};


const iconSize = rs(84, 100, 116);

const styles = StyleSheet.create({
 container: {
   flex: 1,
   backgroundColor: '#F5F5FF',
 },
 header: {
   flexDirection: 'row',
   alignItems: 'center',
   justifyContent: 'space-between',
   paddingHorizontal: rs(16, 20, 24),
   paddingVertical: rs(12, 16, 18),
   backgroundColor: '#FFFFFF',
 },
 backButton: {
   width: rs(36, 40, 44),
   height: rs(36, 40, 44),
   alignItems: 'center',
   justifyContent: 'center',
 },
 backIcon: {
   fontSize: rs(20, 24, 28),
   color: '#333',
 },
 headerTitle: {
   fontSize: rs(20, 26, 30),
   fontWeight: '900',
   color: '#333',
   letterSpacing: -0.6,
 },
 placeholder: {
   width: rs(36, 40, 44),
 },
 scrollView: {
   flex: 1,
 },
 iconContainer: {
   alignItems: 'center',
   marginTop: rs(28, 40, 48),
   marginBottom: rs(18, 24, 28),
 },
 pendingIcon: {
   width: iconSize,
   height: iconSize,
   borderRadius: iconSize / 2,
   backgroundColor: '#FFF4E6',
   alignItems: 'center',
   justifyContent: 'center',
 },
 approvedIcon: {
   width: iconSize,
   height: iconSize,
   borderRadius: iconSize / 2,
   backgroundColor: '#E8F5E9',
   alignItems: 'center',
   justifyContent: 'center',
 },
 rejectedIcon: {
   width: iconSize,
   height: iconSize,
   borderRadius: iconSize / 2,
   backgroundColor: '#FFEBEE',
   alignItems: 'center',
   justifyContent: 'center',
 },
 iconText: {
   fontSize: rs(36, 48, 56),
 },
 statusTitle: {
   fontSize: rs(22, 28, 32),
   fontWeight: '700',
   color: '#333',
   textAlign: 'center',
   marginBottom: 12,
   paddingHorizontal: rs(16, 20, 24),
 },
 statusDescription: {
   fontSize: rs(13, 15, 16),
   color: '#666',
   textAlign: 'center',
   lineHeight: rs(19, 22, 24),
   paddingHorizontal: rs(24, 32, 40),
   marginBottom: rs(24, 32, 40),
 },
 feedbackContainer: {
   backgroundColor: '#FFF3CD',
   marginHorizontal: rs(16, 20, 24),
   padding: rs(12, 16, 18),
   borderRadius: 12,
   marginBottom: rs(24, 32, 40),
   borderLeftWidth: 4,
   borderLeftColor: '#FF9800',
 },
 feedbackHeader: {
   flexDirection: 'row',
   alignItems: 'center',
   marginBottom: 8,
 },
 feedbackIcon: {
   fontSize: rs(16, 20, 24),
   marginRight: 8,
 },
 feedbackTitle: {
   fontSize: rs(14, 16, 17),
   fontWeight: '600',
   color: '#856404',
 },
 feedbackMessage: {
   fontSize: rs(12, 14, 15),
   color: '#856404',
   lineHeight: rs(18, 20, 22),
 },
 timelineContainer: {
   backgroundColor: '#FFFFFF',
   marginHorizontal: rs(16, 20, 24),
   padding: rs(16, 20, 24),
   borderRadius: 16,
   marginBottom: rs(18, 24, 28),
 },
 timelineItem: {
   flexDirection: 'row',
   alignItems: 'flex-start',
 },
 timelineDot: {
   width: 16,
   height: 16,
   borderRadius: 8,
   backgroundColor: '#E0E0E0',
   marginTop: 2,
   marginRight: 12,
 },
 timelineDotActive: {
   backgroundColor: '#166534',
 },
 timelineContent: {
   flex: 1,
 },
 timelineTitle: {
   fontSize: rs(13, 15, 16),
   fontWeight: '600',
   color: '#333',
   marginBottom: 4,
 },
 timelineTitleInactive: {
   color: '#999',
 },
 timelineDate: {
   fontSize: rs(11, 13, 14),
   color: '#999',
 },
 timelineLine: {
   width: 2,
   height: 24,
   backgroundColor: '#E0E0E0',
   marginLeft: 7,
   marginVertical: 4,
 },
 buttonContainer: {
   padding: rs(16, 20, 24),
   backgroundColor: '#FFFFFF',
   borderTopWidth: 1,
   borderTopColor: '#F0F0F0',
 },
 resubmitButton: {
   backgroundColor: '#166534',
   paddingVertical: rs(13, 16, 18),
   borderRadius: 12,
   flexDirection: 'row',
   alignItems: 'center',
   justifyContent: 'center',
 },
 resubmitButtonText: {
   color: '#FFFFFF',
   fontSize: rs(14, 16, 17),
   fontWeight: '600',
   marginRight: 8,
 },
 buttonIcon: {
   color: '#FFFFFF',
   fontSize: rs(16, 18, 20),
 },
 demoContainer: {
   backgroundColor: '#FFFFFF',
   marginHorizontal: rs(16, 20, 24),
   padding: rs(16, 20, 24),
   borderRadius: 16,
   marginBottom: rs(18, 24, 28),
 },
 demoTitle: {
   fontSize: rs(12, 14, 15),
   fontWeight: '600',
   color: '#666',
   marginBottom: 12,
 },
 demoButtons: {
   flexDirection: 'row',
   justifyContent: 'space-between',
 },
 demoButton: {
   flex: 1,
   paddingVertical: rs(8, 10, 12),
   borderRadius: 8,
   alignItems: 'center',
   marginHorizontal: 4,
 },
 demoButtonPending: {
   backgroundColor: '#FFF4E6',
 },
 demoButtonApproved: {
   backgroundColor: '#E8F5E9',
 },
 demoButtonRejected: {
   backgroundColor: '#FFEBEE',
 },
 demoButtonText: {
   fontSize: rs(11, 13, 14),
   fontWeight: '600',
   color: '#333',
 },
});


export default StoreVerificationScreen;