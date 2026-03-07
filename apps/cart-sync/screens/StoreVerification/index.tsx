
import React, { useState } from 'react';
import {
 View,
 Text,
 StyleSheet,
 TouchableOpacity,
 ScrollView,
 StatusBar,
} from 'react-native';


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


const styles = StyleSheet.create({
 container: {
   flex: 1,
   backgroundColor: '#F5F5FF',
 },
 header: {
   flexDirection: 'row',
   alignItems: 'center',
   justifyContent: 'space-between',
   paddingHorizontal: 20,
   paddingVertical: 16,
   backgroundColor: '#FFFFFF',
 },
 backButton: {
   width: 40,
   height: 40,
   alignItems: 'center',
   justifyContent: 'center',
 },
 backIcon: {
   fontSize: 24,
   color: '#333',
 },
 headerTitle: {
   fontSize: 26,
   fontWeight: '900',
   color: '#FFFFFF',
   letterSpacing: -0.6,
 },
 placeholder: {
   width: 40,
 },
 scrollView: {
   flex: 1,
 },
 iconContainer: {
   alignItems: 'center',
   marginTop: 40,
   marginBottom: 24,
 },
 pendingIcon: {
   width: 100,
   height: 100,
   borderRadius: 50,
   backgroundColor: '#FFF4E6',
   alignItems: 'center',
   justifyContent: 'center',
 },
 approvedIcon: {
   width: 100,
   height: 100,
   borderRadius: 50,
   backgroundColor: '#E8F5E9',
   alignItems: 'center',
   justifyContent: 'center',
 },
 rejectedIcon: {
   width: 100,
   height: 100,
   borderRadius: 50,
   backgroundColor: '#FFEBEE',
   alignItems: 'center',
   justifyContent: 'center',
 },
 iconText: {
   fontSize: 48,
 },
 statusTitle: {
   fontSize: 28,
   fontWeight: '700',
   color: '#333',
   textAlign: 'center',
   marginBottom: 12,
   paddingHorizontal: 20,
 },
 statusDescription: {
   fontSize: 15,
   color: '#666',
   textAlign: 'center',
   lineHeight: 22,
   paddingHorizontal: 32,
   marginBottom: 32,
 },
 feedbackContainer: {
   backgroundColor: '#FFF3CD',
   marginHorizontal: 20,
   padding: 16,
   borderRadius: 12,
   marginBottom: 32,
   borderLeftWidth: 4,
   borderLeftColor: '#FF9800',
 },
 feedbackHeader: {
   flexDirection: 'row',
   alignItems: 'center',
   marginBottom: 8,
 },
 feedbackIcon: {
   fontSize: 20,
   marginRight: 8,
 },
 feedbackTitle: {
   fontSize: 16,
   fontWeight: '600',
   color: '#856404',
 },
 feedbackMessage: {
   fontSize: 14,
   color: '#856404',
   lineHeight: 20,
 },
 timelineContainer: {
   backgroundColor: '#FFFFFF',
   marginHorizontal: 20,
   padding: 20,
   borderRadius: 16,
   marginBottom: 24,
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
   fontSize: 15,
   fontWeight: '600',
   color: '#333',
   marginBottom: 4,
 },
 timelineTitleInactive: {
   color: '#999',
 },
 timelineDate: {
   fontSize: 13,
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
   padding: 20,
   backgroundColor: '#FFFFFF',
   borderTopWidth: 1,
   borderTopColor: '#F0F0F0',
 },
 resubmitButton: {
   backgroundColor: '#166534',
   paddingVertical: 16,
   borderRadius: 12,
   flexDirection: 'row',
   alignItems: 'center',
   justifyContent: 'center',
 },
 resubmitButtonText: {
   color: '#FFFFFF',
   fontSize: 16,
   fontWeight: '600',
   marginRight: 8,
 },
 buttonIcon: {
   color: '#FFFFFF',
   fontSize: 18,
 },
 demoContainer: {
   backgroundColor: '#FFFFFF',
   marginHorizontal: 20,
   padding: 20,
   borderRadius: 16,
   marginBottom: 24,
 },
 demoTitle: {
   fontSize: 14,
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
   paddingVertical: 10,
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
   fontSize: 13,
   fontWeight: '600',
   color: '#333',
 },
});


export default StoreVerificationScreen;