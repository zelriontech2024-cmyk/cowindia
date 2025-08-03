import React, { useState, useCallback, useMemo } from 'react';
import {
    StyleSheet,
    View,
    Text,
    Modal,
    Alert
} from 'react-native';
import { TouchableOpacity as OldTouch } from 'react-native';
import { colors } from '../common/theme';
import i18n from 'i18n-js';
import RadioForm, { RadioButton, RadioButtonInput, RadioButtonLabel } from 'react-native-simple-radio-button';
import { SECONDORY_COLOR, MAIN_COLOR } from '../common/sharedFunctions';
import { fonts } from '../common/font';
import { getLangKey } from 'common/src/other/getLangKey';
import * as ImagePicker from 'expo-image-picker';
import { TouchableOpacity } from 'react-native';

const REQUIRED_FIELDS = ['field1', 'field2'];

const CustomRadioButton = ({ obj, index, isSelected, onPress, isRTL }) => (
    <RadioButton labelHorizontal={true} key={index} style={{ flexDirection: isRTL ? 'row-reverse' : 'row' }}>
        <RadioButtonInput
            obj={obj}
            index={index}
            isSelected={isSelected}
            onPress={onPress}
            buttonSize={15}
            buttonOuterSize={26}
            buttonWrapStyle={{ marginLeft: 10 }}
            buttonColor={MAIN_COLOR}
        />
        <RadioButtonLabel
            obj={obj}
            index={index}
            labelHorizontal={true}
            onPress={onPress}
        />
    </RadioButton>
);

const ImageUploadSection = ({ optionIndex, uploadedImages, pickImage, t }) => (
    <View>
        {REQUIRED_FIELDS.map((field) => (
            <View key={field} style={styles.imageUploadContainer}>
                <TouchableOpacity
                    onPress={() => pickImage(optionIndex, field)}
                    style={styles.uploadIcon}
                >
                    <Text style={styles.uploadButtonText}>{t(field)}</Text>
                </TouchableOpacity>
                {uploadedImages.some(
                    (img) => img.optionIndex === optionIndex && img.fieldType === field
                ) ? (
                    <Text style={styles.uploadedText}>{t('image_uploaded')}</Text>
                ) : (
                    <Text style={styles.uploadPrompt}>{t('upload_prompt')}</Text>
                )}
            </View>
        ))}
    </View>
);

export function OptionModal(props) {
    const {
        settings,
        tripdata,
        optionModalStatus,
        onPressCancel,
        handleGetEstimate,
        handleOptionSelection,
        handleParcelTypeSelection,
        instructionData,
        handleSetOptionImage
    } = props;

    const { t } = i18n;
    const isRTL = useMemo(() =>
        i18n.locale.indexOf('he') === 0 || i18n.locale.indexOf('ar') === 0,
        [i18n.locale]
    );

    const [uploadedImages, setUploadedImages] = useState([]);
    const [activeOption, setActiveOption] = useState(
        () => tripdata?.carType?.options[0]
    );

    const pickImage = useCallback(async (optionIndex, fieldType) => {
        try {
            const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
            if (status !== 'granted') {
                Alert.alert(t('permission_required'), t('media_library_permission_needed'));
                return;
            }

            const result = await ImagePicker.launchImageLibraryAsync({
                mediaTypes: ImagePicker.MediaTypeOptions.Images,
                allowsEditing: true,
                quality: 1,
            });

            if (!result.canceled) {
                setUploadedImages(prevImages => {
                    const newImage = {
                        optionIndex,
                        fieldType,
                        uri: result.assets[0].uri,
                    };

                    const existingImageIndex = prevImages.findIndex(
                        img => img.optionIndex === optionIndex && img.fieldType === fieldType
                    );

                    if (existingImageIndex !== -1) {
                        const updatedImages = [...prevImages];
                        updatedImages[existingImageIndex] = newImage;
                        return updatedImages;
                    }

                    return [...prevImages, newImage];
                });
            }
        } catch (error) {
            console.error('Image picking error:', error);
            Alert.alert(t('error'), t('image_upload_failed'));
        }
    }, [t]);

    const handleOptionChange = useCallback((option, index) => {
        setActiveOption(option);
        handleOptionSelection(index);
    }, [handleOptionSelection]);

    const validateAndUploadImages = async (currentOptionIndex, uploadedFiles) => {
        for (const file of uploadedFiles) {
            const response = await fetch(file.uri);
            if (!response.ok) {
                throw new Error(`Failed to fetch file: ${file.uri}`);
            }
            const fileBlob = await response.blob();
            handleSetOptionImage(currentOptionIndex, file.fieldType, fileBlob);
        }
    };

    const handleValidateAndSubmit = useCallback(async () => {
        const currentOption = activeOption || tripdata?.carType?.options[0];
        const currentOptionIndex = tripdata?.carType?.options.findIndex(
            (option) => option.description === currentOption.description
        );

        if (currentOption.imageRequired) {
            const missingImages = REQUIRED_FIELDS.filter(
                (field) => !uploadedImages.some(
                    (img) => img.optionIndex === currentOptionIndex && img.fieldType === field
                )
            );

            if (missingImages.length > 0) {
                Alert.alert(
                    t('upload_required'),
                    `${t('please_upload_images_for_options')} ${t(
                        getLangKey(currentOption.description)
                    )} : ${missingImages.map((image) => t(image)).join(', ')}`
                );
                return;
            }
        }

        try {
            const uploadedFiles = uploadedImages.filter(
                (img) => img.optionIndex === currentOptionIndex
            );

            await validateAndUploadImages(currentOptionIndex, uploadedFiles);
            handleGetEstimate();
        } catch (error) {
            console.error('Error uploading images:', error);
            Alert.alert(t('error'), t('failed_upload_doc'));
        }
    }, [activeOption, tripdata, uploadedImages, t, handleGetEstimate, handleSetOptionImage]);

    const formatOptionLabel = useCallback((amount, description) => (
        settings.swipe_symbol === false
            ? `${settings.symbol} ${amount} - ${t(getLangKey(description))}`
            : `${amount} ${settings.symbol} - ${t(getLangKey(description))}`
    ), [settings, t]);

    const renderParcelTypes = useMemo(() => (
        tripdata.carType?.parcelTypes && (
            <View style={styles.sectionContainer}>
                <Text style={[styles.sectionTitle, isRTL && styles.rtlText]}>
                    {t('parcel_type')}
                </Text>
                <RadioForm
                    initial={0}
                    formHorizontal={false}
                    labelHorizontal={true}
                    buttonColor={colors.Radio_BUTTON}
                    labelColor={colors.BLACK}
                    style={styles.radioForm}
                    labelStyle={styles.radioLabel}
                    selectedButtonColor={colors.BLACK}
                    selectedLabelColor={colors.BLACK}
                >
                    {tripdata.carType.parcelTypes.map((obj, i) => (
                        <CustomRadioButton
                            key={i}
                            obj={{
                                label: formatOptionLabel(obj.amount, obj.description),
                                value: i
                            }}
                            index={i}
                            isSelected={instructionData.parcelTypeIndex === i}
                            onPress={handleParcelTypeSelection}
                            isRTL={isRTL}
                        />
                    ))}
                </RadioForm>
            </View>
        )
    ), [tripdata.carType?.parcelTypes, isRTL, t, instructionData.parcelTypeIndex, handleParcelTypeSelection, formatOptionLabel]);

    return (
        <Modal
            animationType="fade"
            transparent={true}
            visible={optionModalStatus}
        >
            <View style={styles.centeredView}>
                <View style={styles.modalView}>
                    {renderParcelTypes}

                    <View style={styles.sectionContainer}>
                        <Text style={[styles.sectionTitle, isRTL && styles.rtlText]}>
                            {t('options')}
                        </Text>
                        <RadioForm
                            initial={0}
                            formHorizontal={false}
                            labelHorizontal={true}
                            buttonColor={MAIN_COLOR}
                            labelColor={colors.BLACK}
                            style={styles.radioForm}
                            labelStyle={styles.radioLabel}
                            selectedButtonColor={MAIN_COLOR}
                            selectedLabelColor={colors.BLACK}
                        >
                            {tripdata?.carType?.options.map((option, i) => (
                                <View key={i} style={styles.optionContainer}>
                                    <CustomRadioButton
                                        obj={{
                                            label: formatOptionLabel(option.amount, option.description),
                                            value: i
                                        }}
                                        index={i}
                                        isSelected={instructionData.optionIndex === i}
                                        onPress={() => handleOptionChange(option, i)}
                                        isRTL={isRTL}
                                    />

                                    {instructionData.optionIndex === i && option.imageRequired && (
                                        <ImageUploadSection
                                            optionIndex={i}
                                            uploadedImages={uploadedImages}
                                            pickImage={pickImage}
                                            t={t}
                                        />
                                    )}
                                </View>
                            ))}
                        </RadioForm>
                    </View>

                    <View style={[styles.buttonContainer, isRTL && styles.rtlButtonContainer]}>
                        <OldTouch
                            onPress={onPressCancel}
                            style={[styles.modalButtonStyle, styles.cancelButton, isRTL ? styles.rtlLeftButton : styles.rtlRightButton]}
                        >
                            <Text style={styles.modalButtonTextStyle}>{t('cancel')}</Text>
                        </OldTouch>
                        <OldTouch
                            onPress={handleValidateAndSubmit}
                            style={[styles.modalButtonStyle, styles.okButton, isRTL ? styles.rtlRightButton : styles.rtlLeftButton]}
                        >
                            <Text style={styles.modalButtonTextStyle}>{t('ok')}</Text>
                        </OldTouch>
                    </View>
                </View>
            </View>
        </Modal>
    );
}

const styles = StyleSheet.create({
    centeredView: {
        flex: 1,
        justifyContent: 'center',
        backgroundColor: colors.BACKGROUND
    },
    modalView: {
        margin: 20,
        backgroundColor: 'white',
        borderRadius: 20,
        padding: 35,
        alignItems: 'flex-start',
        shadowColor: '#000',
        shadowOffset: {
            width: 0,
            height: 2
        },
        shadowOpacity: 0.25,
        shadowRadius: 4,
        elevation: 5
    },
    sectionContainer: {
        width: '100%',
        marginBottom: 20
    },
    sectionTitle: {
        color: colors.BLACK,
        fontFamily: fonts.Bold,
        fontSize: 16,
        textAlign: 'left'
    },
    rtlText: {
        textAlign: 'right'
    },
    radioForm: {
        marginTop: 10
    },
    radioLabel: {
        marginLeft: 0
    },
    optionContainer: {
        marginBottom: 10,
    },
    imageUploadContainer: {
        flexDirection: 'column',
        alignItems: 'center',
        marginTop: 10,
    },
    uploadIcon: {
        backgroundColor: MAIN_COLOR,
        padding: 10,
        borderRadius: 5,
        marginRight: 10,
    },
    uploadButtonText: {
        color: colors.WHITE
    },
    uploadedText: {
        color: colors.GREEN,
        fontSize: 14,
    },
    uploadPrompt: {
        color: colors.RED,
        fontSize: 14,
    },
    buttonContainer: {
        flexDirection: 'row',
        marginTop: 20,
        alignSelf: 'center',
        height: 40,
    },
    rtlButtonContainer: {
        flexDirection: 'row-reverse'
    },
    modalButtonStyle: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
        backgroundColor: SECONDORY_COLOR,
        width: 100,
        height: 40,
        elevation: 0,
        borderRadius: 10
    },
    cancelButton: {
        backgroundColor: colors.RED
    },
    okButton: {
        backgroundColor: colors.GREEN
    },
    rtlLeftButton: {
        marginLeft: 5
    },
    rtlRightButton: {
        marginRight: 5
    },
    modalButtonTextStyle: {
        color: colors.WHITE,
        fontFamily: fonts.Bold,
        fontSize: 18
    }
});