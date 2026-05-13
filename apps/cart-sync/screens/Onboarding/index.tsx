import AsyncStorage from '@react-native-async-storage/async-storage';
import { CommonActions, useNavigation } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import React, { useEffect } from 'react';
import { BackHandler, StatusBar } from 'react-native';
import { RootStackParamList } from '@adipeli/shared-types/src/navigation';

import { ONBOARDING_COMPLETE_KEY } from '../../constants/storageKeys';
import OnboardingFlow from './OnboardingFlow';

type NavProp = NativeStackNavigationProp<RootStackParamList>;

export default function OnboardingScreen() {
  const navigation = useNavigation<NavProp>();

  useEffect(() => {
    const backHandler = BackHandler.addEventListener('hardwareBackPress', () => {
      BackHandler.exitApp();
      return true;
    });
    return () => backHandler.remove();
  }, []);

  const markDone = async () => {
    await AsyncStorage.setItem(ONBOARDING_COMPLETE_KEY, 'true');
    navigation.dispatch(CommonActions.reset({ index: 0, routes: [{ name: 'sign-in' }] }));
  };

  return (
    <>
      <StatusBar barStyle="light-content" backgroundColor="#083b30" />
      <OnboardingFlow onComplete={markDone} />
    </>
  );
}
