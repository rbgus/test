exports.validatorOutput = (schema, parameter) => {
    let validateObj = schema.validate(parameter)

    if ( typeof(validateObj.error) == "object" ){
        console.log(validateObj.error.details.message)
        return { "status" : 200, result: { column:validateObj.error, message : validateObj.error.details[0]}};
    }else{
        return null;
    }
}