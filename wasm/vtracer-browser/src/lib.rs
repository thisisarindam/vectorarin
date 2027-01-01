use wasm_bindgen::prelude::*;
use vtracer::{ColorImage, Config, FitMode, Hierarchical};

#[wasm_bindgen]
pub fn convert_rgba(rgba: &[u8], width: u32, height: u32, mode: &str, max_colors: u32) -> Result<String, JsValue> {
    let expected = (width as usize).checked_mul(height as usize).and_then(|n| n.checked_mul(4)).ok_or_else(|| JsValue::from_str("Image dimensions overflow"))?;
    if width == 0 || height == 0 || rgba.len() != expected { return Err(JsValue::from_str("Invalid RGBA buffer dimensions")); }
    let fit = match mode { "pixel" => FitMode::Pixel, "polygon" => FitMode::Polygon, "spline" => FitMode::Spline, _ => return Err(JsValue::from_str("Unsupported fitting mode")) };
    let image = ColorImage { pixels: rgba.to_vec(), width: width as usize, height: height as usize };
    let mut config = Config::default();
    config.mode = fit;
    config.hierarchical = Hierarchical::Cutout;
    config.max_colors = Some(max_colors.clamp(2, 64) as usize);
    let pipeline = config.build().map_err(|e| JsValue::from_str(&e.to_string()))?;
    pipeline.to_svg(&image).map_err(|e| JsValue::from_str(&e.to_string()))
}
