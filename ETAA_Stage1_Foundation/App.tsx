import React, { useEffect, useMemo, useState } from 'react';
import {
  Platform,
  Pressable,
  StatusBar,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import {
  Camera,
  useCameraDevice,
  useCameraPermission,
  useFrameOutput,
} from 'react-native-vision-camera';
import { createSynchronizable } from 'react-native-worklets';

type PermissionState = 'requesting' | 'granted' | 'denied';

type CameraStatus = 'REQUESTING' | 'DENIED' | 'NO REAR CAMERA' | 'STARTING' | 'LIVE' | 'ERROR';

export default function App(): React.JSX.Element {
  const { hasPermission, requestPermission } = useCameraPermission();
  const device = useCameraDevice('back');
  const [permissionState, setPermissionState] = useState<PermissionState>(
    hasPermission ? 'granted' : 'requesting',
  );
  const [isPreviewing, setIsPreviewing] = useState(false);
  const [cameraFailed, setCameraFailed] = useState(false);
  const [fps, setFps] = useState(0);

  const frameCounter = useMemo(
    () => createSynchronizable(0, { fixedType: true }),
    [],
  );

  const frameOutput = useFrameOutput({
    targetResolution: { width: 320, height: 180 },
    pixelFormat: 'yuv',
    onFrame(frame) {
      'worklet';
      try {
        frameCounter.setBlocking((previous) => previous + 1);
      } finally {
        frame.dispose();
      }
    },
  });

  useEffect(() => {
    let mounted = true;

    if (hasPermission) {
      setPermissionState('granted');
      return () => {
        mounted = false;
      };
    }

    setPermissionState('requesting');
    void requestPermission()
      .then((granted) => {
        if (mounted) setPermissionState(granted ? 'granted' : 'denied');
      })
      .catch(() => {
        if (mounted) setPermissionState('denied');
      });

    return () => {
      mounted = false;
    };
  }, [hasPermission, requestPermission]);

  useEffect(() => {
    const interval = setInterval(() => {
      const framesInLastSecond = frameCounter.getBlocking();
      frameCounter.setBlocking(0);
      setFps(framesInLastSecond);
    }, 1000);

    return () => clearInterval(interval);
  }, [frameCounter]);

  const retryPermission = (): void => {
    setPermissionState('requesting');
    void requestPermission()
      .then((granted) => setPermissionState(granted ? 'granted' : 'denied'))
      .catch(() => setPermissionState('denied'));
  };

  const cameraStatus: CameraStatus = !hasPermission
    ? permissionState === 'denied'
      ? 'DENIED'
      : 'REQUESTING'
    : !device
      ? 'NO REAR CAMERA'
      : cameraFailed
        ? 'ERROR'
        : isPreviewing
          ? 'LIVE'
          : 'STARTING';

  const statusColor = cameraStatus === 'LIVE' ? '#53E0AE' : '#F4BE62';
  const topInset = Platform.OS === 'android' ? (StatusBar.currentHeight ?? 0) : 48;
  const canShowCamera = hasPermission && device !== undefined && !cameraFailed;

  return (
    <View style={styles.root}>
      <StatusBar barStyle="light-content" backgroundColor="transparent" translucent />

      {canShowCamera ? (
        <Camera
          style={StyleSheet.absoluteFill}
          device={device}
          isActive={true}
          outputs={[frameOutput]}
          onPreviewStarted={() => {
            setIsPreviewing(true);
            setCameraFailed(false);
          }}
          onPreviewStopped={() => setIsPreviewing(false)}
          onError={() => {
            setCameraFailed(true);
            setIsPreviewing(false);
          }}
        />
      ) : (
        <View style={styles.emptyPreview} />
      )}

      <View pointerEvents="box-none" style={[styles.hud, { paddingTop: topInset + 12 }]}>
        <View style={styles.topPanel}>
          <View>
            <Text style={styles.brand}>ETAA</Text>
            <Text style={styles.subtitle}>STAGE 01 · CAMERA</Text>
          </View>
          <View style={styles.metrics}>
            <View style={styles.metric}>
              <Text style={styles.metricLabel}>FPS</Text>
              <Text style={styles.metricValue}>{isPreviewing ? String(fps) : '--'}</Text>
            </View>
            <View style={styles.metricDivider} />
            <View style={styles.metric}>
              <Text style={styles.metricLabel}>CAMERA</Text>
              <View style={styles.statusRow}>
                <View style={[styles.statusDot, { backgroundColor: statusColor }]} />
                <Text style={[styles.metricValue, { color: statusColor }]}>{cameraStatus}</Text>
              </View>
            </View>
          </View>
        </View>

        {(!hasPermission || !device || cameraFailed) && (
          <View style={styles.notice}>
            <Text style={styles.noticeTitle}>
              {!hasPermission
                ? permissionState === 'denied'
                  ? 'CAMERA PERMISSION REQUIRED'
                  : 'REQUESTING CAMERA PERMISSION'
                : !device
                  ? 'REAR CAMERA UNAVAILABLE'
                  : 'CAMERA FAILED TO START'}
            </Text>
            <Text style={styles.noticeBody}>
              {!hasPermission
                ? 'Allow camera access to show the live rear-camera preview.'
                : !device
                  ? 'This device does not report an available rear camera.'
                  : 'Close and reopen the app to try starting the camera again.'}
            </Text>
            {!hasPermission && permissionState === 'denied' && (
              <Pressable
                accessibilityRole="button"
                onPress={retryPermission}
                style={({ pressed }) => [styles.permissionButton, pressed && styles.pressed]}
              >
                <Text style={styles.permissionButtonText}>TRY AGAIN</Text>
              </Pressable>
            )}
          </View>
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: '#05090B',
  },
  emptyPreview: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: '#05090B',
  },
  hud: {
    ...StyleSheet.absoluteFillObject,
    paddingHorizontal: 16,
  },
  topPanel: {
    minHeight: 78,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderWidth: 1,
    borderColor: 'rgba(83,224,174,0.45)',
    borderRadius: 8,
    backgroundColor: 'rgba(5,9,11,0.78)',
  },
  brand: {
    color: '#F0F5F3',
    fontSize: 22,
    fontWeight: '900',
    letterSpacing: 3,
  },
  subtitle: {
    marginTop: 3,
    color: '#A9BBB4',
    fontSize: 9,
    fontWeight: '700',
    letterSpacing: 1.2,
  },
  metrics: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  metric: {
    minWidth: 63,
    alignItems: 'center',
  },
  metricLabel: {
    color: '#A9BBB4',
    fontSize: 8,
    fontWeight: '800',
    letterSpacing: 1,
  },
  metricValue: {
    marginTop: 5,
    color: '#F0F5F3',
    fontSize: 12,
    fontWeight: '900',
    letterSpacing: 0.4,
  },
  metricDivider: {
    width: 1,
    height: 34,
    marginHorizontal: 7,
    backgroundColor: 'rgba(169,187,180,0.35)',
  },
  statusRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  statusDot: {
    width: 7,
    height: 7,
    marginRight: 5,
    borderRadius: 4,
  },
  notice: {
    alignSelf: 'center',
    maxWidth: 360,
    marginTop: 20,
    paddingHorizontal: 18,
    paddingVertical: 16,
    borderWidth: 1,
    borderColor: 'rgba(244,190,98,0.45)',
    borderRadius: 8,
    backgroundColor: 'rgba(5,9,11,0.9)',
  },
  noticeTitle: {
    color: '#F4BE62',
    fontSize: 11,
    fontWeight: '900',
    letterSpacing: 0.7,
  },
  noticeBody: {
    marginTop: 7,
    color: '#D1DCD7',
    fontSize: 12,
    lineHeight: 18,
  },
  permissionButton: {
    alignSelf: 'flex-start',
    marginTop: 12,
    paddingHorizontal: 13,
    paddingVertical: 9,
    borderRadius: 5,
    backgroundColor: '#53E0AE',
  },
  permissionButtonText: {
    color: '#06130F',
    fontSize: 10,
    fontWeight: '900',
    letterSpacing: 0.8,
  },
  pressed: {
    opacity: 0.72,
  },
});
