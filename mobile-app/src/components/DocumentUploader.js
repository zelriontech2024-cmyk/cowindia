import React, { useState } from 'react';
import { StyleSheet, View, Text, Alert, TouchableOpacity } from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import { colors } from '../common/theme';
import { fonts } from '../common/font';

export function ImageUploadComponent({ onImageUpload }) {
    const [uploadedImage, setUploadedImage] = useState(null);

    const pickImage = async () => {
        try {
            const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
            if (status !== 'granted') {
                Alert.alert('Permission Required', 'Media library permission is needed to upload an image.');
                return;
            }
            const result = await ImagePicker.launchImageLibraryAsync({
                mediaTypes: ImagePicker.MediaTypeOptions.Images,
                allowsEditing: true,
                quality: 1,
            });

            if (!result.canceled) {
                const uri = result.assets[0].uri;
                setUploadedImage(uri);
                onImageUpload?.(uri); 
            }
        } catch (error) {
            console.error('Image picking error:', error);
            Alert.alert('Error', 'Image upload failed. Please try again.');
        }
    };

    return (
        <View style={styles.container}>
            <TouchableOpacity onPress={pickImage} style={styles.uploadButton}>
                <Text style={styles.uploadButtonText}>{uploadedImage ? 'Change Image' : 'Upload Image'}</Text>
            </TouchableOpacity>
            {uploadedImage && <Text style={styles.successText}>Image Uploaded Successfully!</Text>}
        </View>
    );
}

const styles = StyleSheet.create({
    container: {
        alignItems: 'center',
        margin: 20,
    },
    uploadButton: {
        backgroundColor: colors.PRIMARY,
        padding: 10,
        borderRadius: 5,
    },
    uploadButtonText: {
        color: colors.WHITE,
        fontFamily: fonts.Bold,
        fontSize: 16,
    },
    successText: {
        color: colors.GREEN,
        marginTop: 10,
        fontSize: 14,
    },
});
